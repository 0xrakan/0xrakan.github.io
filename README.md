# 0xrakan.github.io

My personal site, built with Jekyll and served by GitHub Pages. The home page is a
paper plane flying through my story: Chicago, Riyadh, Pittsburgh, Silicon Valley.

## Editing content

Everything lives in `_data/`, so you rarely touch HTML:

- `_data/profile.yml`: name, intro, about, links, music credit
- `_data/journey.yml`: the stops on the flight and their cards (courses, work, research).
  Add a project under a card's `missions:`. Add a new semester by copying a stop.
- `_data/credentials.yml`: certifications and recognition (the passport stamps)
- `_posts/`: writeups, served at `/research/<title>/`

Deep links open a card directly, for example `/#coolify` or `/#14-757`.

## Music

`assets/audio/theme.mp3` plays when a visitor presses "Take off with music". Delete the file
and the music button disappears. The credit comes from `music:` in `_data/profile.yml`.

## Resume

Save a PDF as `assets/Rakan-Almutairi-Resume.pdf` and a "Resume (PDF)" link appears.

## Run it locally (optional)

```
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000.

## Easter eggs

There are a few. Start by reading the page source.
