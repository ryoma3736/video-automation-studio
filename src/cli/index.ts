#!/usr/bin/env node
/**
 * CLI Tool for Video Automation Studio
 * Command-line interface for script processing and slide generation
 */

import "dotenv/config";

import { Command } from "commander";
import * as fs from "fs/promises";
import * as path from "path";
import { getDefaultScriptService } from "../services/scriptService.js";
import { loadTemplates, getDefaultSlideService, generateMarpMarkdown } from "../services/slideService.js";
import { getDefaultStorage } from "../services/storageService.js";
import { startServer } from "../api/server.js";
import { logger } from "../utils/logger.js";

const program = new Command();

// Initialize storage
const storage = getDefaultStorage();
storage.initialize().catch((err) => {
  logger.error("Failed to initialize storage", { error: err });
});

/**
 * studio:ingest - Ingest a new script from markdown file
 */
program
  .command("studio:ingest")
  .description("Ingest a new script from markdown file")
  .argument("<file>", "Path to markdown file")
  .option("-t, --title <title>", "Script title")
  .option("-a, --author <author>", "Script author")
  .option("-o, --output <path>", "Output path for script JSON", "./data/scripts")
  .action(async (file: string, options: any) => {
    try {
      await storage.initialize();
      const scriptService = getDefaultScriptService();
      
      const markdown = await fs.readFile(file, "utf-8");
      const title = options.title || path.basename(file, ".md");

      const script = scriptService.createScript(title, markdown, {
        author: options.author,
      });

      await scriptService.saveScript(script);

      console.log(`✅ Script ingested successfully`);
      console.log(`   ID: ${script.id}`);
      console.log(`   Title: ${script.title}`);
      console.log(`   Saved to storage`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

/**
 * studio:normalize - Normalize a script
 */
program
  .command("studio:normalize")
  .description("Normalize a script using LLM")
  .argument("<scriptFile>", "Path to script JSON file")
  .option("-o, --output <path>", "Output path for normalized script")
  .option("-i, --script-id <id>", "Script ID (if using storage)")
  .action(async (scriptFile: string, options: any) => {
    try {
      await storage.initialize();
      const scriptService = getDefaultScriptService();

      let script;
      if (options.scriptId) {
        script = await scriptService.loadScript(options.scriptId);
        if (!script) {
          throw new Error(`Script not found: ${options.scriptId}`);
        }
      } else {
        const content = await fs.readFile(scriptFile, "utf-8");
        script = JSON.parse(content);
      }

      console.log("🤖 Normalizing script with LLM...");
      const normalized = await scriptService.normalizeScript(script);

      if (!options.scriptId && options.output) {
        await fs.writeFile(options.output, JSON.stringify(normalized, null, 2));
        console.log(`✅ Script normalized successfully`);
        console.log(`   Output: ${options.output}`);
      } else {
        console.log(`✅ Script normalized successfully`);
        console.log(`   Script ID: ${normalized.id}`);
      }
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

/**
 * studio:segment - Segment a script into sections
 */
program
  .command("studio:segment")
  .description("Segment a normalized script into sections")
  .argument("<scriptFile>", "Path to script JSON file")
  .option("-o, --output <path>", "Output path for sections JSON")
  .option("-i, --script-id <id>", "Script ID (if using storage)")
  .action(async (scriptFile: string, options: any) => {
    try {
      await storage.initialize();
      const scriptService = getDefaultScriptService();

      let script;
      if (options.scriptId) {
        script = await scriptService.loadScript(options.scriptId);
        if (!script) {
          throw new Error(`Script not found: ${options.scriptId}`);
        }
      } else {
        const content = await fs.readFile(scriptFile, "utf-8");
        script = JSON.parse(content);
      }

      if (!script.normalized_markdown) {
        throw new Error("Script must be normalized before segmentation");
      }

      console.log("🤖 Segmenting script with LLM...");
      const sections = await scriptService.segmentScript(script);

      console.log(`✅ Script segmented successfully`);
      console.log(`   Sections: ${sections.length}`);
      console.log(`   Script ID: ${script.id}`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

/**
 * slides:plan - Plan slides from sections
 */
program
  .command("slides:plan")
  .description("Plan slides from sections using LLM")
  .argument("<sectionsFile>", "Path to sections JSON file")
  .option("-t, --templates <path>", "Path to templates JSON")
  .option("-o, --output <path>", "Output path for slide specs JSON")
  .option("-i, --script-id <id>", "Script ID")
  .action(async (sectionsFile: string, options: any) => {
    try {
      await storage.initialize();
      const slideService = getDefaultSlideService();
      const scriptService = getDefaultScriptService();

      let sections;
      let scriptId = options.scriptId;

      if (scriptId) {
        sections = await scriptService.loadSections(scriptId);
        if (!sections) {
          throw new Error(`Sections not found for script: ${scriptId}`);
        }
      } else {
        const content = await fs.readFile(sectionsFile, "utf-8");
        const data = JSON.parse(content);
        sections = data.sections;
        scriptId = sections[0]?.scriptId || "temp";
      }

      const templates = await loadTemplates(options.templates);

      console.log("🤖 Planning slides with LLM...");
      const slideSpecs = await slideService.planSlides(scriptId, sections, templates);

      console.log(`✅ Slides planned successfully`);
      console.log(`   Specs: ${slideSpecs.length}`);
      console.log(`   Script ID: ${scriptId}`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

/**
 * slides:render - Render slides to Marp markdown
 */
program
  .command("slides:render")
  .description("Render slides to Marp markdown")
  .argument("<specsFile>", "Path to slide specs JSON file")
  .option("-t, --templates <path>", "Path to templates JSON")
  .option("-o, --output <path>", "Output path for Marp markdown", "./output/slides.md")
  .action(async (specsFile: string, options: any) => {
    try {
      const content = await fs.readFile(specsFile, "utf-8");
      const { specs } = JSON.parse(content);

      const templates = await loadTemplates(options.templates);

      console.log("📝 Generating Marp markdown...");
      const markdown = generateMarpMarkdown(specs, templates);

      const outputPath = options.output;
      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await fs.writeFile(outputPath, markdown);

      console.log(`✅ Slides rendered successfully`);
      console.log(`   Output: ${outputPath}`);
      console.log(`   Use Marp CLI to convert to PDF/PNG:`);
      console.log(`   npx @marp-team/marp-cli ${outputPath} -o output.pdf`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

/**
 * make - End-to-end: script.md -> narrated 9:16 mp4
 *        LLM (normalize/segment/slidespec) via subscription (claude-local),
 *        TTS (macOS say) + Remotion render + ffmpeg mux — all local.
 */
program
  .command("make")
  .description("End-to-end: script.md -> narrated 9:16 mp4 (LLM via subscription, local render+TTS)")
  .argument("<scriptFile>", "Path to script markdown (.md)")
  .requiredOption("-o, --output <path>", "Output mp4 path")
  .option("-t, --title <title>", "Video title")
  .option("-a, --author <author>", "Author")
  .option("--width <n>", "Output width px", "1080")
  .option("--height <n>", "Output height px", "1920")
  .option("--fps <n>", "Frames per second", "30")
  .option("--voice <voice>", "TTS voice (macOS say), e.g. Kyoko")
  .option("--templates <path>", "Templates JSON path")
  .option("--keep-intermediate", "Keep intermediate audio/video files", false)
  .option("--short", "Condense to a vertical short (<= --max-sec) via LLM", false)
  .option("--max-sec <n>", "Target max narration seconds for --short", "60")
  .action(async (scriptFile: string, options: any) => {
    try {
      const markdown = await fs.readFile(scriptFile, "utf-8");
      const title = options.title || path.basename(scriptFile, ".md");
      const scriptService = getDefaultScriptService();
      const slideService = getDefaultSlideService();

      console.log("🤖 [1/4] normalize (LLM / subscription)...");
      const script0 = scriptService.createScript(title, markdown, {
        author: options.author,
      });
      const normalized = await scriptService.normalizeScript(script0);

      if (options.short) {
        const maxSec = parseInt(options.maxSec, 10) || 60;
        const maxChars = Math.round(maxSec * 7); // ja ~7 chars/sec read speed
        console.log(`🤖 [1.5/4] condense to <=${maxSec}s short (LLM / subscription)...`);
        const { getDefaultLLMClient } = await import("../services/llmService.js");
        const llm = getDefaultLLMClient();
        const prompt =
          `次の解説台本を、縦型ショート動画(最大約${maxSec}秒)向けに凝縮してください。\n` +
          `- 日本語の話し言葉でテンポよく、最も重要な要点のみ\n` +
          `- 全体で約${maxChars}文字以内（読み上げが${maxSec}秒以内になる長さ）\n` +
          `- マークダウン見出しは2〜4個程度、各セクションは短く\n` +
          `- 本文のみを出力（前置き・解説・コードフェンスは不要）\n\n` +
          `---\n${normalized.normalized_markdown}\n---`;
        const condensed = (await llm.complete(prompt)).trim();
        if (condensed.length === 0) {
          throw new Error("condense returned empty output");
        }
        normalized.normalized_markdown = condensed;
        normalized.raw_markdown = condensed;
        console.log(
          `   condensed: ${condensed.length} chars (~${Math.round(condensed.length / 7)}s)`
        );
      }

      console.log("🤖 [2/4] segment (LLM / subscription)...");
      const sections = await scriptService.segmentScript(normalized);
      console.log(`   sections: ${sections.length}`);

      console.log("🤖 [3/4] slide plan (LLM / subscription)...");
      const templates = await loadTemplates(options.templates);
      const slideSpecs = await slideService.planSlides(normalized.id, sections, templates);
      const specBySection = new Map(slideSpecs.map((sp) => [sp.section_id, sp]));

      const makeSections = sections.map((sec: any) => {
        const sp = specBySection.get(sec.id);
        if (!sp || !sp.slides || sp.slides.length === 0) {
          throw new Error(`No slides planned for section ${sec.id}`);
        }
        return { id: sec.id, narration: sec.text, slides: sp.slides };
      });

      console.log("🎬 [4/4] TTS + render + mux (local)...");
      const { makeVideo } = await import("../services/videoMakeService.js");
      const res = await makeVideo(makeSections, options.output, {
        title,
        voice: options.voice,
        style: {
          width: parseInt(options.width, 10),
          height: parseInt(options.height, 10),
          fps: parseInt(options.fps, 10),
        },
        keepIntermediate: options.keepIntermediate,
      });
      console.log(
        `✅ Done: ${res.outPath} (${res.durationSec.toFixed(1)}s, ${res.sections} sections, ${res.slides} slides)`
      );
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

/**
 * video:render - Render a slidespec JSON to mp4 via Remotion (local, deterministic, no LLM)
 */
program
  .command("video:render")
  .description("Render a slidespec JSON to mp4 via Remotion (local, deterministic, no LLM)")
  .argument("<specsFile>", "Path to JSON: { title, slides: SlideSpec[], timings: Timing[] }")
  .requiredOption("-o, --output <path>", "Output mp4 path")
  .option("--width <n>", "Output width px", "1080")
  .option("--height <n>", "Output height px", "1920")
  .option("--fps <n>", "Frames per second", "30")
  .action(async (specsFile: string, options: any) => {
    try {
      const content = await fs.readFile(specsFile, "utf-8");
      const data = JSON.parse(content);
      // Lazy import so Remotion's heavy deps load only when actually rendering.
      const { buildRenderProps, renderExplainerVideo } = await import(
        "../services/videoRenderService.js"
      );
      const props = buildRenderProps(
        { title: data.title },
        data.slides ?? [],
        data.timings ?? [],
        {
          width: parseInt(options.width, 10),
          height: parseInt(options.height, 10),
          fps: parseInt(options.fps, 10),
        }
      );
      console.log(
        `🎬 Rendering ${props.slides.length} slides (${props.width}x${props.height} @${props.fps}fps, ${props.totalDurationSec.toFixed(1)}s) -> ${options.output}`
      );
      await fs.mkdir(path.dirname(path.resolve(options.output)), { recursive: true });
      const out = await renderExplainerVideo(props, options.output);
      console.log(`✅ Rendered: ${out}`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

/**
 * server:start - Start API server
 */
program
  .command("server:start")
  .description("Start the API server")
  .option("-p, --port <port>", "Port number", "3000")
  .action((options: any) => {
    const port = parseInt(options.port, 10);
    startServer(port);
  });

/**
 * info - Display system information
 */
program
  .command("info")
  .description("Display system information")
  .action(async () => {
    console.log("📊 Video Automation Studio");
    console.log("   Version: 1.0.0");
    console.log("   Node:", process.version);
    console.log("");
    console.log("Available commands:");
    console.log("   studio:ingest    - Ingest markdown script");
    console.log("   studio:normalize - Normalize script with LLM");
    console.log("   studio:segment   - Segment script into sections");
    console.log("   slides:plan      - Plan slides from sections");
    console.log("   slides:render    - Render slides to Marp markdown");
    console.log("   server:start     - Start API server");
  });

// Parse command line arguments
program.parse();
