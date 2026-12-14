# Bundled typefaces

These font files are loaded locally by `../typography.css`. A generated
project does not request a font CDN or depend on locally installed classic Apple
fonts. The licenses are also retained as a CSS license comment in production
builds.

| Files                                         | Author and upstream source                                                                                          | License                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `ChicagoKare-Regular.woff2`                   | Duane King, [Chicago Kare](https://github.com/KingDuane/Chicago-Kare/tree/dca7a9e4f2b971e39cf3a5e8a3f9309d4293d56d) | [MIT](ChicagoKare-LICENSE.txt)                 |
| `Inter-Regular.woff2`, `Inter-SemiBold.woff2` | The Inter Project Authors, [Inter 4.1](https://github.com/rsms/inter/tree/v4.1/docs/font-files)                     | [SIL Open Font License 1.1](Inter-LICENSE.txt) |

Chicago Kare is a community recreation used for compact interface chrome. It is
not Apple's Charcoal font or a claim of pixel-identical Mac OS 9 typography. Inter
is the readable text face for documents, descriptions, small status text and fields.
The single Chicago Kare face is mapped to the UI's normal and bold weights to avoid
synthetic bold outlines.
Its CSS size adjustment aligns its small cap height with the compact 12-pixel UI
without modifying the redistributed font binary.

Neither family covers Chinese. The shared stack explicitly falls back to PingFang
SC on macOS, Microsoft YaHei on Windows, and Noto Sans CJK SC where available,
followed by the browser's sans-serif fallback. CJK glyphs can therefore differ by
host; Latin UI lettering does not depend on the host font installation.

## Inter subsets

The first screen uses the two `Inter-Latin-*.woff2` subsets derived from the
bundled Inter 4.1 originals under the same SIL Open Font License. The full
files remain available on demand for characters such as Greek and Cyrillic.
Keep the Unicode ranges in `../typography.css` aligned with the subsets.

To regenerate them from this directory with FontTools 4.69.1 and Brotli 1.2.1,
run the following command. Normal builds use the checked-in files.

```sh
for weight in Regular SemiBold; do
  python3 -m fontTools.subset "Inter-$weight.woff2" \
    --unicodes='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2212,U+2215,U+FEFF,U+FFFD' \
    --flavor=woff2 --output-file="Inter-Latin-$weight.woff2"
done
```
