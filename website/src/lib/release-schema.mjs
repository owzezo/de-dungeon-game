import { z } from 'astro/zod';
import { PLATFORMS, isAllowedDownloadUrl, isValidSha256, isValidVersion, normalizeVersion } from './releases.mjs';

const downloadSchema = z.object({
  url: z.string(),
  sha256: z
    .string()
    .transform((hash) => hash.toLowerCase())
    .refine(isValidSha256, 'sha256 moet 64 hexadecimale tekens zijn')
    .optional(),
});

// De build faalt als een releasebestand een link naar een andere plek bevat
export const releaseSchema = z
  .object({
    version: z.string().refine(isValidVersion, 'version moet de vorm 1.2.0 hebben').transform(normalizeVersion),
    date: z.coerce.date(),
    downloads: z
      .object(Object.fromEntries(PLATFORMS.map((platform) => [platform, downloadSchema.optional()])))
      .strict(),
  })
  .superRefine((release, context) => {
    for (const platform of PLATFORMS) {
      const download = release.downloads[platform];
      if (download && !isAllowedDownloadUrl(download.url, release.version)) {
        context.addIssue({
          code: 'custom',
          path: ['downloads', platform, 'url'],
          message: `Downloadlink moet naar een asset van v${release.version} in de GitHub Releases van onze eigen repo wijzen`,
        });
      }
    }
  });
