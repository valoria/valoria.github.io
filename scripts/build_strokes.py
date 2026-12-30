"""Bundle the measurement table, notebook and supporting sources."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

def build():
    root=Path("strokes")
    source=Path("scripts/strokes")
    html=(source/'page.html').read_text()
    offline=html.replace('../assets/','assets/').replace(
        'href="../#projects"', 'href="./strokes.html"').replace(
        'href="../#tennis">View notebook', 'href="./README.md">Read guide').replace(
        'href="./Tennis-Stroke-Patterns.zip" download>Project files (.zip)',
        'href="./motion.csv" download>Data (.csv)').replace(
        ' · <a href="../tennis/match.html">Distance covered by point</a>', '')
    def populate(template):
        return template.replace('__CURVES__',(root/'curves.json').read_text()).replace(
            '__EXAMPLES__',(root/'examples.json').read_text())
    (root/'strokes.html').write_text(populate(html))
    with ZipFile(root/'Tennis-Stroke-Patterns.zip','w',compression=ZIP_DEFLATED) as z:
        base="Tennis-Stroke-Patterns/"
        z.writestr(base+'strokes.html',populate(offline))
        z.writestr(base+'pipeline/page.html',offline)
        for path in sorted(source.iterdir()):
            if path.suffix in ('.json','.py'):
                if path.name=='stats.py':
                    stats=path.read_text().replace('Path(__file__).resolve().parents[2] / "strokes"','Path(__file__).resolve().parent.parent').replace('Path("strokes")','Path("..")')
                    stats+='\n    (root/"strokes.html").write_text(Path("page.html").read_text().replace("__CURVES__", (root/"curves.json").read_text()).replace("__EXAMPLES__", (root/"examples.json").read_text()))\n'
                    z.writestr(base+'pipeline/stats.py',stats)
                else:z.write(path, base+'pipeline/'+path.name)
        for name in ['motion.csv','server_checks.csv','methods.py','README.md','requirements.txt',
                     'Tennis_Stroke_Patterns.ipynb','strokes.js','curves.json','examples.json','poses.js','poses.css','technique.js','replay.css','replay.js','replays.js','hd-replays.csv','Tennis-Match-Clips.zip']:
            z.write(root/name,base+name)
        for path in sorted((root/'replays').glob('*.mp4')):
            z.write(path,base+'replays/'+path.name)
        for path in sorted((root/'frames').glob('*.png')):
            z.write(path,base+'frames/'+path.name)
        demo=(root/'technique.html').read_text().replace('../assets/','assets/').replace(
            'href="../#tennis"', 'href="./strokes.html"')
        z.writestr(base+'technique.html',demo)
        z.write('assets/mark.svg',base+'assets/mark.svg')
        for path in sorted(Path('assets/fonts').iterdir()):
            if path.is_file():z.write(path,base+'assets/fonts/'+path.name)
if __name__=='__main__':
    build()
