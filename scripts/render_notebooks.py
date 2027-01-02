"""Render executed notebooks into the project cards. Run from the checkout root.
Dependencies: markdown-it-py, pygments and lxml. This script never executes inputs.
"""
from base64 import b64decode
from build_tennis import build as build_tennis
from build_strokes import build as build_strokes
from html import escape
import json
from pathlib import Path
import re
from zipfile import ZipFile

from lxml import html
from markdown_it import MarkdownIt
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer

dst = Path('notebooks')
page = Path('index.html')
md = MarkdownIt("commonmark", {"html": False}).enable("table")
fmt = HtmlFormatter(nowrap=True, classprefix="py-")
archive = "Biomedical-Case-Studies.zip"
projects = [
    ('erbb2','01_ERBB2_expression.ipynb','Cancer multi-omics',
     'How much does RNA add to DNA when predicting HER2?',
     'Across 863 breast tumors, adding RNA to DNA copy number raised cross-validated R² from 0.597 to 0.671. RNA alone reached 0.668.',
     'TCGA · CPTAC', 'HER2 prediction',
     'ERBB2 expression and protein levels by DNA copy number, with cross-validated model scores.'),
    ('p53','02_p53_DNA_contacts.ipynb','Structural biology',
     'Do two hotspots explain why p53 mutations cluster near DNA?',
     'Two positions, R248 and R273, accounted for roughly three quarters of the mutations near DNA in each of two breast cancer cohorts.',
     'PDB · TCGA · METABRIC', 'p53 and DNA contacts',
     'Recurrence by p53 residue and contact enrichment before and after excluding R248 and R273.'),
    ('pbmc','03_Paired_immune_responses.ipynb','Single-cell genomics',
     'Which immune cells respond more strongly to interferon beta?',
     'In all eight donors, ISG15 expression rose more in monocytes and STAT1 rose more in CD4 T cells. The analysis covered 24,673 cells.',
     'GEO · GSE96583', 'Immune cell responses',
     'Paired changes in ISG15 and STAT1 expression across eight donors in two cell types.')
]

def code(s):
    return highlight(s,PythonLexer(),fmt)

def markdown(s):
    raw = md.render(s)
    raw = re.sub(r'href="../studies/(\w+)\.py"',r'href="./notebooks/\1.html"',raw)
    raw = raw.replace('href="../DATA.md"','href="./notebooks/sources.html"')
    raw = raw.replace('<a href=', '<a target="_blank" rel="noopener noreferrer" href=')
    raw = re.sub(r'<(/?)h1>',r'<\1h4 class="nb-heading">',raw).replace('</h4 class="nb-heading">','</h4>')
    return re.sub(r'<(/?)h2>',r'<\1h5>',raw)

def table(s, num):
    dom = html.fragment_fromstring(s,create_parent=True)
    src = dom.xpath('.//table')
    if len(src)!=1:
        raise ValueError('Expected one dataframe per output')
    elements = {'table','thead','tbody','tr','td','th','tfoot'}
    for node in src[0].iter():
        if node.tag not in elements:
            raise ValueError('Unexpected table element')
        attrs = {k:v for k,v in node.attrib.items() if k in {'colspan','rowspan'} and v.isdigit()}
        node.attrib.clear()
        node.attrib.update(attrs)
    tbl = html.tostring(src[0],encoding='unicode')
    return f'<div class="nb-grid" tabindex="0" role="region" aria-label="Results table for cell {num}">{tbl}</div>'

def notebook(slug,filename,fig_alt,folder=dst):
    nb=json.loads((folder/filename).read_text())
    content=[]
    n=0
    for cell in nb['cells']:
        s=''.join(cell['source'])
        if cell['cell_type']=='markdown':
            content.append('<div class="nb-prose">'+markdown(s)+'</div>')
            continue
        if cell['cell_type']!='code' or not cell['execution_count']:
            raise ValueError('Only executed notebook cells are supported')
        num=cell['execution_count']
        content.append(f'<div class="nb-input"><span class="nb-count">In [{num}]</span><pre tabindex="0"><code>{code(s)}</code></pre></div>')
        outputs=[]
        for out in cell['outputs']:
            data=out.get('data',{})
            if out['output_type']=='error':
                raise ValueError('Failed execution')
            if 'image/png' in data:
                n+=1
                img=f'{slug}-{n}.png'
                (folder/img).write_bytes(b64decode(''.join(data['image/png'])))
                outputs.append(f'<a class="nb-figure" href="./{folder.name}/{img}" target="_blank" rel="noopener" title="Open figure at full size"><img loading="lazy" src="./{folder.name}/{img}" width="1860" height="844" alt="{fig_alt[n-1] if isinstance(fig_alt,tuple) else fig_alt}"></a>')
            elif 'text/html' in data:
                outputs.append(table(''.join(data['text/html']),num))
            else:
                plain=''.join(out.get('text',data.get('text/plain',[])))
                outputs.append('<pre class="nb-text">'+escape(plain)+'</pre>')
        if outputs:
            content.append(f'<div class="nb-result"><span class="nb-count">Out [{num}]</span><div>{"".join(outputs)}</div></div>')
    return '\n'.join(content)

def card(slug,filename,field,title,question,source,short,alt):
    sport = slug == "tennis"
    kind = "fun" if sport else "personal"
    badge = "Fun stuff" if sport else "Independent analysis"
    folder = Path("strokes") if sport else dst
    contents=notebook(slug,filename,alt,folder)
    results = "./strokes/strokes.html" if sport else f"./notebooks/results.html#{slug}"
    package = "./strokes/Tennis-Stroke-Patterns.zip" if sport else f"./notebooks/{archive}"
    files = "frame measurements and video processing scripts" if sport else "Python modules and data"
    source_html = (f'<a class="source" href="{results}"><svg class="icon" aria-hidden="true"><use href="#grid"/></svg>{source}</a>'
                   if sport else f'<p class="source"><svg class="icon" aria-hidden="true"><use href="#database"/></svg>{source}</p>')
    return f"""
        <article class="study nb-study {slug}" id="{slug}" data-kind="{kind}" data-field="{slug}" data-notebook aria-labelledby="{slug}-title">
          <div class="cover"><span class="status"><svg class="icon" aria-hidden="true"><use href="#code"/></svg>{badge}</span></div>
          <div class="study-main">
            <p class="field">{field}</p>
            <h3 id="{slug}-title">{title}</h3>
            <p class="question">{question}</p>
            {source_html}
          </div>
          <details name="study-method">
            <summary><span class="nb-label"><svg class="icon" aria-hidden="true"><use href="#book"/></svg>View notebook<span class="sr-only"> for {short}</span></span><i aria-hidden="true"></i></summary>
            <div class="method nb-method">
              <div class="nb-view" data-project="{slug}">
                <div class="nb-tools">
                  <span class="nb-name"><svg class="icon" aria-hidden="true"><use href="#book"/></svg>{short}</span>
                  <div class="nb-actions">
                    <button type="button" data-code aria-controls="{slug}-content">Hide code</button>
                    <button type="button" data-expand aria-haspopup="dialog">Expand</button>
                    <a href="./{folder.name}/{filename}" download>Download .ipynb</a>
                    <button type="button" data-close aria-label="Close notebook"><svg class="icon" aria-hidden="true"><use href="#close"/></svg></button>
                  </div>
                </div>
                <div class="nb-scroll" id="{slug}-content" tabindex="0" role="region" aria-label="{short} notebook preview">
                  <div class="nb-content">
                    <div class="nb-links"><span>Jupyter · Python 3</span>
                      <a href="{results}" target="_blank" rel="noopener">{'Compare skeletons' if sport else 'Interactive results'}</a>
                      <a href="{package}" download>All project files (.zip)</a>
                    </div>
                    {contents}
                    <div class="nb-end"><p>To rerun this notebook, download the <a href="{package}" download>project files</a> with the {files}. This exploratory analysis used AI assistance for code and writing.</p><button type="button" data-top>Back to notebook start</button></div>
                  </div>
                </div>
              </div>
            </div>
          </details>
        </article>"""

def appendix(name,title,body):
    (dst/f'{name}.html').write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>{title} | Valoria (Zhimin) Zhou</title>
<link rel="stylesheet" href="../styles.css?v=sky-92c0e7"><link rel="stylesheet" href="../notebooks.css?v=sky-92c0e7"></head>
<body><main class="nb-doc"><a href="../#notebooks">Valoria (Zhimin) Zhou · Biomedical notebooks</a>{body}</main></body></html>""")

with ZipFile(dst/archive) as z:
    base='Biomedical-Case-Studies/'
    for slug,filename,*_ in projects:
        if (dst/filename).read_bytes()!=z.read(base+'notebooks/'+filename):
            raise ValueError('Update the downloadable archive to match the notebooks')
    for name in ['prepare','erbb2','p53','pbmc']:
        data=z.read(f'{base}studies/{name}.py').decode()
        appendix(name,name+'.py',f'<h1>{name}.py</h1><pre tabindex="0"><code>{code(data)}</code></pre>')
    sources=md.render(z.read(base+'DATA.md').decode())
    for target in ['sources','audit']:
        (dst/f'{target}.json').write_bytes(z.read(base+'inputs/'+target+'.json'))
    appendix('sources','Data sources',sources.replace('href="inputs/','href="./'))

s=page.read_text()
piece=''.join(card(*entry) for entry in projects)
start='<!-- begin notebooks -->'
end='<!-- end notebooks -->'
page.write_text(s.split(start)[0]+start+'\n      <div class="cards notebook-work" id="notebooks">'+piece+'\n      </div>\n      '+end+s.split(end)[1])

build_tennis()
build_strokes()
sport_card=card(
    'tennis','Tennis_Stroke_Patterns.ipynb','Computer vision · Tennis',
    'Federer vs. Djokovic in motion',
    'Watch 11 moments from Wimbledon’s 2019 final in HD. Trace the ball in slow motion and compare movement patterns across 787 strokes.',
    'Watch the clips and compare skeletons', 'Tennis stroke patterns',
    ('Federer and Djokovic backhands 160 ms after the stroke, individually and superimposed.',
     'Median wrist movement on backhands, forehands and serves, with the interval before volleys and groundstrokes.'))
s=page.read_text()
start='<!-- begin tennis -->'
end='<!-- end tennis -->'
assert s.count(start)==s.count(end)==1
page.write_text(s.split(start)[0]+start+sport_card+'\n        '+end+s.split(end)[1])
