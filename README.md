# 0xrakan.github.io

My personal site, built with Jekyll and served by GitHub Pages.

## Editing content

Everything lives in `_data/`, so you rarely touch HTML:

- `_data/profile.yml`: name, intro, about, links
- `_data/journey.yml`: every semester, course and job (the Path section, newest first).
  Each project under `missions:` also becomes a card in Selected work.
- `_data/cves.yml`: the CVE list in the highlights
- `_data/skills.yml`: What I work with
- `_data/credentials.yml`: certifications and recognition
- `_posts/`: writeups, served at `/research/<title>/`

Deep links open a card directly, for example `/#coolify` or `/#14-757`.

## Resume

Your resume lives at `assets/Rakan-Almutairi-Resume.pdf`. Upload a new PDF with the same name to update it; the Resume buttons (top bar, hero, contact) link to it automatically.

## Run it locally (optional)

```
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000.
