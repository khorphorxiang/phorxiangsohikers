# How to run your GPX website (phorxiangsohikers)

Everything here is done on your phone. You never need to touch code.

## Add a new trail (2 minutes)

1. **Get the GPX onto your phone**
   - **Suunto app:** open the workout → tap the **⋯** (three dots, top right) → choose **GPX** → **Save to Files** (iPhone) or save to Downloads (Android).
   - **Zepp app:** open the workout and look for **Share** or **⋯** → **Export GPX**. (This menu changes between Zepp versions. If you can't find it, tell Claude what you see.)
2. Open **app.pagescms.org** in Safari/Chrome and sign in with GitHub (it stays signed in).
3. Open your site → **Trails** → **Add trail**.
4. Fill in:
   - **Trail name**, e.g. Broga Hill
   - **GPX file**: tap it and pick the file you saved in step 1
   - **Level**, **Region**, **Area**
   - **Waze meeting point**: type the place name as you'd search it in Waze, or paste a Waze link
   - **Instagram reel link** (optional), **Time**, **Trail notes** (optional)
5. Tap **Save**. Your website updates by itself in about **1–2 minutes**.

You don't type distance, climb or peak height. The website works them out from the GPX and draws the map and elevation chart.
Heart rate and other watch data are removed from the public download automatically.

## Add a GPX to a trail that says "GPX coming soon"

Trails → tap the trail → **GPX file** → pick the file → **Save**.

## Change or remove a trail

Trails → tap the trail → change anything → **Save**. To remove it, use the **⋯** menu → **Delete**.

## Change your name, intro, photo or Instagram link

**Site settings** → edit → **Save**.

## Your own domain (about RM50 a year)

1. Buy the name (e.g. `phorxiangsohikers.com`) from a registrar such as Cloudflare, Namecheap or a Malaysian one like Exabytes.
2. In **Site settings**, type it into **Your own domain** and Save.
3. In the registrar, add these DNS records (Claude can walk you through this):
   - 4 × **A** records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - 1 × **CNAME** record for `www` → `phorxiangsohikers.github.io`
4. On github.com → your site's repository → **Settings → Pages** → **Custom domain**: type the domain, Save, then tick **Enforce HTTPS** when it lets you (can take up to a day).

## If something looks wrong

On github.com → your repository → **Actions** tab. A red ✗ means the last save didn't publish. Open it and send Claude a screenshot.
