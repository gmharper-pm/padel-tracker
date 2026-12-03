# Stack: padel tracker

- Presentation: React, with Tailwind and shadcn, following DESIGN.md
- Logic: JavaScript, running in the browser
- Data: the browser's storage (my matches, my clubs with indoor or outdoor, and my settings, on my laptop, plus a backup file I can save)
- Build: Vite
- Save: git, backed up on GitHub
- Host: Cloudflare

## What the padel tracker needs from it
Log a competitive match fast, mostly with taps, and work out win, loss or tie, share of games won, opponent and partner strength, and level change. Show how I'm doing overall on one page: my level over time, and the lenses by side, opponent strength and partner strength, plus my shot counts and focus ratings. Load my ~400 past Playtomic matches from a file once, and save a backup file.

## Past the line (possible future scope)
- **Saying a match out loud and having the app fill in the fields:** needs AI working inside the app, to turn what I say into the right fields.
- **Sending a screenshot from Playtomic and having it read the match:** needs AI working inside the app, to read the image.
- **Uploading a clip or video and having it tell me what I did wrong:** needs AI working inside the app, to watch the video.
- **My matches on more than one device:** needs accounts and an online database every device can reach. For now: the backup file.
- **Pulling matches from Playtomic automatically:** needs the app to fetch new information by itself, from a Playtomic connection that isn't public.
