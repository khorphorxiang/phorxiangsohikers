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

## Add photos and your reel to a trail

1. Open **app.pagescms.org** on your phone → **Trails** → tap the trail.
2. **Cover photo**: tap it and pick a photo from your camera roll. This is the big photo at the top, and it also shows on the trail card.
3. **More photos (up to 12)**: pick several photos. They show as a gallery; people tap a photo to see it big.
4. **Instagram reel link**: in Instagram, open your reel → tap the paper plane (or ⋯) → **Copy link** → paste here. The reel plays right on the trail page. YouTube and TikTok links work too.
5. **Instagram photo post link**: same steps for your photo or carousel post. It adds a **See photos on Instagram** button.
6. Tap **Save**. The site updates in about 2 minutes.

Tip: photos straight from the iPhone camera are big (3 to 5 MB). They still work, but the page loads faster if you send a smaller copy (in Photos, share → **Options** or use a "Medium" size when exporting).

## Change or remove a trail

Trails → tap the trail → change anything → **Save**. To remove it, use the **⋯** menu → **Delete**.

## Add or change a trip (Mount Kinabalu, Rinjani…)

1. Open **app.pagescms.org** → **Trips** → tap a trip, or **Add trip**.
2. **Itinerary**: one entry per day. In **Plan**, write one line per item.
3. **Reels**: paste your Instagram reel link. You can add more than one.
4. Don't write the price. The **DM me** buttons open an Instagram chat with you.
5. Trip full or finished? Turn on **Hide this trip from the website**. You can turn it back off any time.
6. Tap **Save**.

Your trips page to share in your bio: https://khorphorxiang.github.io/phorxiangsohikers/trips/

## Brand collaborations

Open **Brand collaborations** in Pages CMS. Add a new brand's name under **Main brands** or **More brands** and save. Drag to change the order.
Under **Photos with brands** you can add event photos with a short caption.
Under **In the news** you can add a link to an article about you.

## Google reviews

Open **Google reviews** in Pages CMS. Update the number of reviews now and then, and change "Checked in" to the month.
To show a hiker's own words, add an item under **Reviews to show** and paste their name and review from Google.
The section is on the home page, the trips page and every trip page.

## 3D maps

Every trip whose **Trails** box names a trail with a GPX gets a 3D map by itself. The coloured lines and the
"Fly the route" button come from the GPX, one colour per day. Add a GPX to a trail, and its line appears.

The sharp satellite picture and the place names are set in `content/map3d.json` (not in the phone form). For a new
mountain, add its area to `tools/satellite.py`, run it, and add an entry to `content/map3d.json`. Without that the 3D
map still works, with a plainer background. Or ask Claude to do it.

## Change your name, intro, photo or Instagram link

**Site settings** → edit → **Save**.

## Your own domain (about RM50 a year)

1. Buy the name (e.g. `phorxiangsohikers.com`) from a registrar such as Cloudflare, Namecheap or a Malaysian one like Exabytes.
2. In **Site settings**, type it into **Your own domain** and Save.
3. In the registrar, add these DNS records (Claude can walk you through this):
   - 4 × **A** records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - 1 × **CNAME** record for `www` → `khorphorxiang.github.io`
4. On github.com → your site's repository → **Settings → Pages** → **Custom domain**: type the domain, Save, then tick **Enforce HTTPS** when it lets you (can take up to a day).

## If something looks wrong

On github.com → your repository → **Actions** tab. A red ✗ means the last save didn't publish. Open it and send Claude a screenshot.
