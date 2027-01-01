BIRDDEX
=======
1. Keep all files in this folder together.
2. Double-click index.html to open it in your browser (Chrome/Edge/Firefox).
3. Photos, two ways:
   a) Put your 3:2 photos in the "images" folder. File names = bird name in lowercase
      with dashes, e.g. images/asian-emerald-dove.jpg (full list: images/FILENAMES.txt).
   b) On the page: click a slot, press ADD PHOTO, pick a photo. It is SAVED in your
      browser, so it is still there next time (same browser, same computer).
      ADD PHOTO again replaces it. RESET PHOTO removes it and goes back to the images folder.
   A photo you add on the page wins over one in the folder. Clearing your browser data
   erases saved photos; photos in the images folder are never lost.
4. Double-click any photo to see it big (click or Esc to close).

Tips: the TIPS button opens photography + bird watching tips; edit them in tips.js.
Files: tips.js (tip messages) | favicon.png (tab icon - replace it with your own logo if you like) | index.html (structure) | style.css (looks/colors) | data.js (birds, groups, IUCN STATUS) | script.js (behavior)
Box wallpapers: THEMES and GROUP_THEME at the top of script.js. IUCN tags: STATUS at the bottom of data.js (default LC).
The pixel font loads from Google Fonts (needs internet); offline it falls back to monospace.

PUBLISHING AS A WEBSITE (owner-only photo upload)
-------------------------------------------------
When the page opens it asks VISITOR or ADMIN. Visitors only see the gallery. ADMIN asks for the
password and then shows ADD PHOTO / RESET PHOTO / GITHUB SETUP (press ADMIN - LOG OUT in the
header to leave admin mode). The password is stored in script.js only as a hash (PW_SHA, PW_DJB).
NOTE: the password only hides the buttons. What really stops strangers from uploading is the
GitHub token, which exists only in your browser.
1. Put this folder in a GitHub repo (files at the top level, not in a sub-folder) and turn on
   Settings > Pages (deploy from main branch). (Netlify/Cloudflare Pages connected to the repo also work.)
2. Make a token: GitHub > Settings > Developer settings > Fine-grained tokens > Generate.
   Repository access: ONLY this repo. Permission: Contents = Read and write.
3. Open your site, choose ADMIN, enter the password, press GITHUB SETUP, enter yourname/birddex,
   main, and paste the token. It is stored only in your browser.
4. Click a bird, ADD PHOTO. The photo is resized, saved into the repo's images folder as
   <bird-name>.jpg, and goes live for everyone in about a minute. Adding again replaces it.
Never share the token. If it leaks, delete it on GitHub and make a new one.

ADD A BIRD: in admin mode press + BIRD, type the name, pick the group. It goes at the end of that group, and the numbers of the birds after it shift down by one.
New birds are saved in extra.js (on GitHub if GITHUB SETUP is done, otherwise only in your browser). Photo name for a new bird: images/<name-in-lowercase-with-dashes>.jpg

WISHLIST (admin only): press WISHLIST in admin mode, then enter the wishlist password. It keeps your money and your list, encrypted in wishlist.enc.
PHOTO VIEWER: zoom with scroll, pinch or the side slider; download icon; admin crop icon (saved for everyone in crops.json).
