# Valoria (Zhimin) Zhou

[Visit the portfolio](https://valoria.github.io/)

This site presents my biomedical machine learning projects, engineering background and personal story. The project filters group work into Coursework, Independent and Fun stuff.

## Run locally

Use Python 3 to serve the repository from its root.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local site](http://127.0.0.1:8000/). The HTML, CSS, JavaScript, notebooks and downloads are ready to serve. GitHub Pages publishes the root of the main branch.

## Update a notebook

The biomedical notebooks and matching project archive are in `notebooks/`. Update both copies together. To refresh the embedded output, tennis pages and project downloads from their source files, run these commands in a Python virtual environment at the repository root.

```sh
python -m pip install markdown-it-py pygments lxml
python scripts/render_notebooks.py
```

The renderer uses the saved notebook outputs. It does not execute the notebooks. See the project downloads for datasets, source acknowledgments and instructions for repeating each analysis.
