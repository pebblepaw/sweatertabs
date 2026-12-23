# SweaterTabs

**Cozy interactive ASCII knit sweaters for your Chrome and Dia New Tab page.**

![SweaterTabs Plush Christmas Preview](store-assets/screenshot-1-plush-christmas.png)

Every new tab opens onto a handcrafted procedural ASCII knit sweater rendered live at 60 fps on HTML5 Canvas. Click anywhere to knit glistening charms that slowly unravel stitch by stitch, drag across the starry winter sky to draw shooting stars, hover over the pines to shake loose falling snow, or weave your own short word right into the wool.

---

## 7 Handcrafted Winter Scenes

Switch live anytime using the quiet bottom-left shuffle icon (or press `[` and `]`):

1. **Plush Christmas (Frost Blue):** All-8 rim-lit snowflakes, cherries, zig-zag pines, smiling snowman with blinking eyes, bell, wreath, and your own live knitted word.
2. **Lush Christmas (Blush Pink):** Full white-laced big hearts with slow glistening sparkles, all-pink soft chevron dividers, blush stocking, emerald mini pines, crescent moon, cocoa mug, and live knitted word.
3. **Santa Sky (Frost Blue):** Mixed-height winter pines that gently sway and drop snow when hovered, winking snowman, meteor showers, and a smiling waving Santa with galloping reindeer.
4. **Santa Sky (Nordic Blue):** Deep Scandinavian twilight edition of Santa Sky.
5. **Jumbo Argyle (Nordic Blue):** Classic 18x14 two-tone woven cashmere diamonds.
6. **Jumbo Argyle (Frost Blue):** Bright winter frost argyle weave.
7. **Jumbo Argyle (Blush Pink):** Warm berry-blush cashmere argyle.

| Lush Christmas | Santa Sky | Snow-Dusted Settings |
| :---: | :---: | :---: |
| ![Lush Christmas](store-assets/screenshot-2-hearts-girly.png) | ![Santa Sky](store-assets/screenshot-3-pines-santa.png) | ![Snow-Dusted Settings](store-assets/screenshot-5-settings-cabin.png) |

---

## Thoughtful Details

- **Live Knitted Text:** Type any short word (up to 7 characters) in Settings and watch it knit directly into patterned sweaters in italic Georgia wool stitches. Open scenes display your optional greeting line (or stay completely blank if you prefer).
- **Tactile Knit Interactions:** Click anywhere to knit one of 5 glistening charms (plush heart, pointy 5-point star, 2-tier pine, loop-hole ribbon bow, and crimson gift box) with soft outward ripples and outside-in stitch unknitting.
- **Hover Snowfall:** Move your cursor across the pine trees in Santa Sky to gently sway the branches and shake loose powdery snow.
- **100% Local & Private:** Zero accounts, zero analytics, zero trackers, and zero outbound network requests. Only uses Chrome's `storage` permission to remember your chosen sweater and settings.

---

## Install

### Chrome Web Store (Recommended)
Works with one click on **Chrome, Arc, Brave, Edge, and Opera**:
[Install SweaterTabs on the Chrome Web Store](https://chromewebstore.google.com/detail/mfpeenjadhoignfpgpedheabpmfdnmad) *(currently in Google review)*

### Load Unpacked (Chrome & Dia)
1. Clone this repository:
   ```bash
   git clone https://github.com/pebblepaw/sweatertabs.git
   cd sweatertabs
   ```
2. **For Chrome:** Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the `sweatertabs` folder.
3. **For Dia (`Cmd+T` support):** Run `python3 scripts/package.py` to generate the Dia build (which adds `background.js` for Dia's `Cmd+T` redirect) at `~/Library/Application Support/SweaterTabs for Dia`, then load that folder unpacked in `dia://extensions`.

---

## Support

SweaterTabs is completely free. If it makes your browser feel a little cozier this winter, you can [buy me a hot cocoa](https://buymeacoffee.com/pebblepaw).

---

## Credits & Inspiration

- Sweater motif balance and holiday knit inspiration from [Basic Apple Guy's Ugly Christmas Sweater 2025 Edition](https://basicappleguy.com/basicappleblog/ugly-christmas-sweater-2025-edition).
- Interactive ASCII new-tab extension inspiration from [`aliplfrh/koi-newtab`](https://github.com/aliplfrh/koi-newtab) (originally built for Helium).
