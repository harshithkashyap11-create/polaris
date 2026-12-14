# Polar visual assets

The user supplied two UI reference images showing the landing and role-selection composition. The implementation uses the same navy/cyan identity with a separately generated photographic background, an original compass SVG and Lucide role icons.

The built-in ImageGen tool generated an Antarctic panoramic landscape with snowy mountains, wide blue sky, foreground expedition tracks and a sunrise glow. A second ImageGen edit removed the visible sun, rays, orange glow and reflection while preserving the landscape, leaving blue-hour ambient light. This permits the same CSS sun to move across every route without retaining a second baked-in sun.

Generated source files:

- `/home/harshithkashyap/.chatgpt-profiles/account3/.codex/generated_images/01a0ea83-9c0a-7323-88d6-340a54fa1337/exec-4b464592-1ab2-4d0c-9fa2-85afe1bdcc27.png`
- `/home/harshithkashyap/.chatgpt-profiles/account3/.codex/generated_images/01a0ea83-9c0a-7323-88d6-340a54fa1337/exec-1ff80455-f2f6-4f84-bf90-11d4def5a59f.png`

The second file was converted to `public/assets/antarctic-blue-hour.webp` for the shipped background, approximately 150KB. It is decorative and is hidden from assistive technology. Public role cards use crops of this same asset. This landscape is illustrative and does not represent current station conditions.
