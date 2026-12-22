Images de partage (LinkedIn, Open Graph) et icônes, à partir du logo officiel (tools/logo-defs.txt) et des couleurs de public/assets/style.css.

    python3 tools/images/make.py      # écrit les gabarits HTML dans tools/images/out/
    node tools/images/shot.js         # capture og-fr.png, og-en.png (1200×627) et icon-512.png

Puis copier og-*.png dans tools/static/assets/ ; apple-touch-icon.png (180 px), logo-512.png et favicon.ico se déduisent de icon-512.png (Pillow).
Relancer ensuite tools/build.sh.
