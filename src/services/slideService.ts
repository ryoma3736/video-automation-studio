/**
 * Slide Service
 * Handles slide planning, rendering, and asset management
 */

import { Section, SlideSpec, TemplateDef, SlideUnit } from "../types/index.js";
import { buildLLMRequest, parseLLMResponse } from "../prompts/index.js";
import { validateSlideSpec } from "../validators/index.js";
import { LLMClient, getDefaultLLMClient } from "./llmService.js";
import { StorageService, getDefaultStorage } from "./storageService.js";
import { logger } from "../utils/logger.js";
import * as fs from "fs/promises";
import * as path from "path";
import { fileURLToPath } from "url";
import { exec } from "child_process";
import { promisify } from "util";

// ESM equivalent of CommonJS __dirname for resolving bundled template paths.
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const execAsync = promisify(exec);

/**
 * Load templates from file
 */
export async function loadTemplates(
  templatePath?: string
): Promise<TemplateDef[]> {
  const defaultPath = path.join(
    __dirname,
    "../../templates/default-templates.json"
  );
  const filePath = templatePath || defaultPath;

  try {
    const content = await fs.readFile(filePath, "utf-8");
    const data = JSON.parse(content);
    return data.templates;
  } catch (error) {
    throw new Error(`Failed to load templates: ${error}`);
  }
}

/**
 * Slide Service Class
 */
export class SlideService {
  private llmClient: LLMClient;
  private storage: StorageService;

  constructor(llmClient?: LLMClient, storage?: StorageService) {
    this.llmClient = llmClient || getDefaultLLMClient();
    this.storage = storage || getDefaultStorage();
  }

  /**
   * Generate slide specifications from sections using LLM
   */
  async planSlides(
    scriptId: string,
    sections: Section[],
    templates: TemplateDef[]
  ): Promise<SlideSpec[]> {
    logger.info("Planning slides", { scriptId, sectionCount: sections.length });

    const prompt = buildLLMRequest({
      task: "slidespec",
      sections_json: { sections },
      templates_json: { templates },
    });

    const response = await this.llmClient.complete(prompt);
    const result = parseLLMResponse("slidespec", response);

    // Validate the generated specs
    const allSlides = result.specs.flatMap((spec: SlideSpec) => spec.slides);
    const validation = validateSlideSpec(allSlides, templates);

    if (!validation.valid) {
      logger.warn("Slide validation errors", { errors: validation.errors });
      logger.warn("Slide validation warnings", { warnings: validation.warnings });
    }

    await this.storage.saveSlideSpecs(scriptId, result.specs);
    logger.info("Slides planned", { scriptId, specCount: result.specs.length });

    return result.specs;
  }

  /**
   * Load slide specs for a script
   */
  async loadSlideSpecs(scriptId: string): Promise<SlideSpec[] | null> {
    return await this.storage.loadSlideSpecs(scriptId);
  }
}

/**
 * Default slide service instance
 */
let defaultSlideService: SlideService | null = null;

export function getDefaultSlideService(): SlideService {
  if (!defaultSlideService) {
    defaultSlideService = new SlideService();
  }
  return defaultSlideService;
}

/**
 * Reset default slide service (useful for testing)
 */
export function resetDefaultSlideService(): void {
  defaultSlideService = null;
}

/**
 * Legacy function exports (for backward compatibility)
 */
export async function planSlides(
  sections: Section[],
  templates: TemplateDef[],
  _llmClient?: (prompt: string) => Promise<string>
): Promise<SlideSpec[]> {
  // This function requires scriptId, but we'll use a temporary approach
  // In practice, this should be called with a scriptId
  const service = getDefaultSlideService();
  const scriptId = sections[0]?.scriptId || "temp";
  return await service.planSlides(scriptId, sections, templates);
}

/**
 * Render slides to images using Marp CLI
 */
export async function renderSlides(
  specs: SlideSpec[],
  templates: TemplateDef[],
  outputDir: string
): Promise<Map<string, string>> {
  logger.info("Rendering slides", {
    specCount: specs.length,
    outputDir,
  });

  // Create output directory
  await fs.mkdir(outputDir, { recursive: true });

  // Generate Marp markdown
  const markdown = generateMarpMarkdown(specs, templates);

  // Save markdown to temporary file
  const tempMdPath = path.join(outputDir, "slides.md");
  await fs.writeFile(tempMdPath, markdown);

  // Check if Marp CLI is available
  const marpAvailable = await checkMarpAvailable();
  if (!marpAvailable) {
    logger.warn("Marp CLI not available, skipping PNG rendering");
    logger.info(
      "To enable slide rendering, install Marp CLI: npm install -g @marp-team/marp-cli"
    );
    return new Map();
  }

  // Render to PDF first (single file)
  const pdfPath = path.join(outputDir, "slides.pdf");
  try {
    const command = `npx @marp-team/marp-cli "${tempMdPath}" -o "${pdfPath}" --allow-local-files`;
    logger.info("Running Marp CLI", { command });

    const { stdout, stderr } = await execAsync(command);
    if (stderr) {
      logger.warn("Marp CLI stderr", { stderr });
    }
    logger.info("Marp rendering complete", { stdout, pdfPath });

    // Convert PDF pages to individual PNGs using ImageMagick or similar
    // For now, we'll return the PDF path
    const slideMap = new Map<string, string>();

    // Map each section to the PDF (in production, extract individual pages)
    specs.forEach((spec) => {
      slideMap.set(spec.section_id, pdfPath);
    });

    logger.info("Slides rendered", {
      slideCount: slideMap.size,
      outputPath: pdfPath,
    });

    return slideMap;
  } catch (error: any) {
    logger.error("Slide rendering failed", { error: error.message });
    throw new Error(`Slide rendering failed: ${error.message}`);
  }
}

/**
 * Check if Marp CLI is available
 */
async function checkMarpAvailable(): Promise<boolean> {
  try {
    await execAsync("npx @marp-team/marp-cli --version");
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Generate slide HTML from template (helper function)
 */
export function generateSlideHTML(
  slide: SlideUnit,
  template: TemplateDef
): string {
  // Simple template rendering - can be enhanced with proper template engine
  let html = `<div class="slide slide-${template.id}">`;

  switch (template.id) {
    case "bullet-hero":
      html += `<h1>${slide.vars.title || ""}</h1>`;
      if (Array.isArray(slide.vars.bullets)) {
        html += "<ul>";
        slide.vars.bullets.forEach((bullet: string) => {
          html += `<li>${bullet}</li>`;
        });
        html += "</ul>";
      }
      break;

    case "quote+visual":
      html += `<blockquote>${slide.vars.quote || ""}</blockquote>`;
      if (slide.vars.source) {
        html += `<cite>${slide.vars.source}</cite>`;
      }
      if (slide.vars.image_ref) {
        html += `<img src="${slide.vars.image_ref}" alt="Visual" />`;
      }
      break;

    case "diagram":
      html += `<h2>${slide.vars.caption || ""}</h2>`;
      if (slide.vars.graph_spec) {
        html += `<pre class="mermaid">${slide.vars.graph_spec}</pre>`;
      }
      break;

    case "title-slide":
      html += `<h1 class="title">${slide.vars.title || ""}</h1>`;
      if (slide.vars.subtitle) {
        html += `<h2 class="subtitle">${slide.vars.subtitle}</h2>`;
      }
      break;

    case "section-header":
      if (slide.vars.section_number) {
        html += `<span class="section-number">${slide.vars.section_number}</span>`;
      }
      html += `<h1>${slide.vars.section_title || ""}</h1>`;
      break;

    case "two-column":
      html += `<h2>${slide.vars.title || ""}</h2>`;
      html += '<div class="columns">';
      html += `<div class="column">${slide.vars.left_content || ""}</div>`;
      html += `<div class="column">${slide.vars.right_content || ""}</div>`;
      html += "</div>";
      break;

    case "fullscreen-image":
      if (slide.vars.image_ref) {
        html += `<img src="${slide.vars.image_ref}" alt="${
          slide.vars.caption || ""
        }" class="fullscreen" />`;
      }
      if (slide.vars.caption) {
        html += `<p class="caption">${slide.vars.caption}</p>`;
      }
      break;

    case "code-snippet":
      html += `<h3>${slide.vars.caption || ""}</h3>`;
      if (slide.vars.code) {
        html += `<pre><code class="language-${
          slide.vars.language || "text"
        }">${slide.vars.code}</code></pre>`;
      }
      break;

    default:
      html += "<p>Unknown template</p>";
  }

  html += "</div>";
  return html;
}

/**
 * Generate Marp markdown from slides
 */
export function generateMarpMarkdown(
  specs: SlideSpec[],
  templates: TemplateDef[]
): string {
  const templateMap = new Map(templates.map((t) => [t.id, t]));

  let markdown = `---
marp: true
theme: default
paginate: true
---

`;

  specs.forEach((spec) => {
    spec.slides.forEach((slide) => {
      const template = templateMap.get(slide.template);
      if (!template) {
        markdown += `\n---\n\n# Error: Unknown template ${slide.template}\n`;
        return;
      }

      markdown += "\n---\n\n";

      switch (template.id) {
        case "bullet-hero":
          markdown += `# ${slide.vars.title || ""}\n\n`;
          if (Array.isArray(slide.vars.bullets)) {
            slide.vars.bullets.forEach((bullet: string) => {
              markdown += `- ${bullet}\n`;
            });
          }
          break;

        case "quote+visual":
          markdown += `> ${slide.vars.quote || ""}\n\n`;
          if (slide.vars.source) {
            markdown += `— ${slide.vars.source}\n`;
          }
          break;

        case "diagram":
          markdown += `## ${slide.vars.caption || ""}\n\n`;
          if (slide.vars.graph_spec) {
            markdown += "```mermaid\n";
            markdown += slide.vars.graph_spec;
            markdown += "\n```\n";
          }
          break;

        case "title-slide":
          markdown += `# ${slide.vars.title || ""}\n\n`;
          if (slide.vars.subtitle) {
            markdown += `## ${slide.vars.subtitle}\n`;
          }
          break;

        case "section-header":
          if (slide.vars.section_number) {
            markdown += `<!-- _class: section-header -->\n`;
            markdown += `**${slide.vars.section_number}**\n\n`;
          }
          markdown += `# ${slide.vars.section_title || ""}\n`;
          break;

        case "code-snippet":
          markdown += `### ${slide.vars.caption || ""}\n\n`;
          if (slide.vars.code) {
            markdown += "```";
            markdown += slide.vars.language || "text";
            markdown += "\n";
            markdown += slide.vars.code;
            markdown += "\n```\n";
          }
          break;

        default:
          markdown += `# ${slide.vars.title || "Unknown Template"}\n`;
      }
    });
  });

  return markdown;
}

/**
 * Save slide specs to file
 */
export async function saveSlideSpecs(
  specs: SlideSpec[],
  outputPath: string
): Promise<void> {
  const content = JSON.stringify({ specs }, null, 2);
  await fs.writeFile(outputPath, content, "utf-8");
}

/**
 * Load slide specs from file
 */
export async function loadSlideSpecs(
  inputPath: string
): Promise<SlideSpec[]> {
  const content = await fs.readFile(inputPath, "utf-8");
  const data = JSON.parse(content);
  return data.specs;
}
