"""Build the match explorer and portable ZIP from the packaged point log."""
from pathlib import Path
from decimal import Decimal
import csv
import json
from zipfile import ZipFile, ZIP_DEFLATED

def build():
    root = Path('tennis')
    with (root/'final-matches.csv').open() as f:
        roster, = list(csv.DictReader(f))
    assert (roster['player1'], roster['player2']) == ('Novak Djokovic', 'Roger Federer')
    points = []
    with (root/'final-points.csv').open() as f:
        for row in csv.DictReader(f):
            assert row['match_id'] == roster['match_id']
            if row['PointWinner'] == '0':
                continue
            values = [int(row[k]) for k in ['PointNumber','SetNo','GameNo','PointServer',
                                            'PointWinner','RallyCount']]
            for k in ('P2DistanceRun','P1DistanceRun'):
                mm = Decimal(row[k])*1000
                assert mm == int(mm) and mm >= 0
                values.append(int(mm))
            points.append(values)
    assert [p[0] for p in points] == list(range(1,423))
    assert [sum(p[i] for p in points) for i in (6,7)] == [5820027,5630183]
    assert max(points,key=lambda p:p[5])[:6] == [242,4,8,2,2,35]
    template = Path('scripts/tennis.html').read_text()
    page = template.replace('__POINTS__', json.dumps(points,separators=(',',':')))
    (root/'match.html').write_text(page)
    # Keep the offline package independent of the surrounding portfolio.
    offline = page.replace('href="../#projects"', 'href="./match.html"').replace(
        'href="../strokes/strokes.html">Compare strokes','href="./README.md">Read guide').replace(
        'href="./Tennis-Movement.zip" download>Project files (.zip)',
        'href="./final-points.csv" download>Point data (.csv)').replace('../assets/', 'assets/')
    with ZipFile(root/'Tennis-Movement.zip','w',compression=ZIP_DEFLATED) as z:
        folder='Tennis-Movement/'
        z.writestr(folder+'match.html',offline)
        for file in ['match.js','04_Tennis_movement.ipynb','final-matches.csv','final-points.csv',
                     'README.md','requirements.txt']:
            z.write(root/file,folder+file)
        z.write('assets/mark.svg',folder+'assets/mark.svg')
        for path in sorted(Path('assets/fonts').iterdir()):
            if path.is_file():
                z.write(path,folder+'assets/fonts/'+path.name)

if __name__=='__main__':
    build()
