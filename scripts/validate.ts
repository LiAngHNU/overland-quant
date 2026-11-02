/**
 * 数据校验脚本。
 *
 * 使用 zod 校验 episodes/ 下所有 JSON 数据是否符合对应 Block 的 schema。
 *
 * 用法：
 *   npx ts-node scripts/validate.ts                    # 校验所有 episodes
 *   npx ts-node scripts/validate.ts --episode 000      # 校验指定 episode
 */

import { z } from "zod";
import path from "path";
import fs from "fs";

// ── 导入 Block schemas ──
import { HookBlockDataSchema } from "../src/blocks/HookBlock";
import { DataCompareBlockDataSchema } from "../src/blocks/DataCompareBlock";
import { ExplainBlockDataSchema } from "../src/blocks/ExplainBlock";
import { CTABlockDataSchema } from "../src/blocks/CTABlock";

// ── Block 类型到 Schema 的映射 ──
const BLOCK_SCHEMAS: Record<string, z.ZodTypeAny> = {
  HookBlock: HookBlockDataSchema,
  DataCompareBlock: DataCompareBlockDataSchema,
  ExplainBlock: ExplainBlockDataSchema,
  CTABlock: CTABlockDataSchema,
};

// ── meta.json schema ──
const MetaSchema = z.object({
  episodeId: z.string(),
  title: z.string(),
  coverFrame: z.number().int().nonneg().optional().default(0),
  douyinCaption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
  totalFrames: z.number().int().positive(),
  scenes: z.array(
    z.object({
      block: z.string(),
      dataFile: z.string(),
      startFrame: z.number().int().nonneg(),
      durationInFrames: z.number().int().positive(),
    }),
  ),
});

interface ValidationError {
  episode: string;
  file: string;
  message: string;
}

function validateEpisode(episodeDir: string): ValidationError[] {
  const errors: ValidationError[] = [];
  const episodeName = path.basename(episodeDir);

  // 1. 校验 meta.json
  const metaPath = path.join(episodeDir, "meta.json");
  if (!fs.existsSync(metaPath)) {
    errors.push({
      episode: episodeName,
      file: "meta.json",
      message: "缺少 meta.json",
    });
    return errors;
  }

  let meta: any;
  try {
    meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
  } catch {
    errors.push({
      episode: episodeName,
      file: "meta.json",
      message: "JSON 格式错误",
    });
    return errors;
  }

  const metaResult = MetaSchema.safeParse(meta);
  if (!metaResult.success) {
    errors.push({
      episode: episodeName,
      file: "meta.json",
      message: metaResult.error.message,
    });
  }

  // 2. 校验每个 scene 的数据文件
  if (meta.scenes) {
    for (const scene of meta.scenes) {
      const dataPath = path.join(episodeDir, "data", scene.dataFile);
      if (!fs.existsSync(dataPath)) {
        errors.push({
          episode: episodeName,
          file: `data/${scene.dataFile}`,
          message: `数据文件不存在（对应 block: ${scene.block}）`,
        });
        continue;
      }

      let data: any;
      try {
        data = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
      } catch {
        errors.push({
          episode: episodeName,
          file: `data/${scene.dataFile}`,
          message: "JSON 格式错误",
        });
        continue;
      }

      const schema = BLOCK_SCHEMAS[scene.block];
      if (!schema) {
        errors.push({
          episode: episodeName,
          file: `data/${scene.dataFile}`,
          message: `未知的 block 类型: ${scene.block}`,
        });
        continue;
      }

      // 对于 ExplainBlock 和 CTABlock 共用 scene-03.json 的情况，
      // 可能需要从 data 中提取子字段
      const result = schema.safeParse(data);
      if (!result.success) {
        errors.push({
          episode: episodeName,
          file: `data/${scene.dataFile}`,
          message: `数据不符合 ${scene.block} schema: ${result.error.message}`,
        });
      }
    }
  }

  return errors;
}

function main(): void {
  const args = process.argv.slice(2);
  let targetEpisode: string | undefined;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--episode" && args[i + 1]) {
      targetEpisode = args[i + 1];
      i++;
    }
  }

  const episodesDir = path.resolve(__dirname, "../src/episodes");
  if (!fs.existsSync(episodesDir)) {
    console.log("⚠️  episodes/ 目录不存在");
    return;
  }

  const episodeDirs = fs
    .readdirSync(episodesDir, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .filter((dirent) => {
      if (targetEpisode) {
        return dirent.name.includes(targetEpisode);
      }
      return true;
    })
    .map((dirent) => path.join(episodesDir, dirent.name));

  if (episodeDirs.length === 0) {
    console.log("⚠️  没有找到匹配的 episode");
    return;
  }

  console.log(`🔍 校验 ${episodeDirs.length} 个 episode...\n`);

  let totalErrors: ValidationError[] = [];
  for (const dir of episodeDirs) {
    const errors = validateEpisode(dir);
    totalErrors = totalErrors.concat(errors);
  }

  if (totalErrors.length === 0) {
    console.log("✅ 所有数据校验通过！");
  } else {
    console.log(`❌ 发现 ${totalErrors.length} 个错误:\n`);
    totalErrors.forEach((err) => {
      console.log(`   [${err.episode}] ${err.file}`);
      console.log(`   → ${err.message}\n`);
    });
    process.exit(1);
  }
}

main();
