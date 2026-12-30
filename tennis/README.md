# Wimbledon 2019 · Tennis movement analysis

Valoria (Zhimin) Zhou

## Explore the match

Extract the full archive and open `match.html` in a browser. Its data and JavaScript work offline. The slider selects a point, the arrows step through matching points, and the jump buttons return to the full match. The selected totals cover every point that matches the filters. The cumulative gap includes only selected points up to the cursor.

## Reproduce the notebook

Start Jupyter in the extracted folder. In a Python 3.12 environment, install the dependencies with `python -m pip install -r requirements.txt` and open `04_Tennis_movement.ipynb`. Select Restart Kernel and Run All. The notebook checks the input hashes, verifies the player order and executes the analyses with a fixed seed. The embedded outputs can be read without rerunning it.

## Data and interpretation

Jeff Sackmann compiled the Grand Slam point-by-point dataset. Source files from the [Aneeshers archive](https://github.com/Aneeshers/tennis-sackmann-archive/tree/main/slam_pointbypoint) are [2019-wimbledon-matches.csv](https://raw.githubusercontent.com/Aneeshers/tennis-sackmann-archive/main/slam_pointbypoint/2019-wimbledon-matches.csv) and [2019-wimbledon-points.csv](https://raw.githubusercontent.com/Aneeshers/tennis-sackmann-archive/main/slam_pointbypoint/2019-wimbledon-points.csv).

I selected match 2019-wimbledon-1701 and kept the columns in final-matches.csv and final-points.csv, preserving all rows for this match. Player 1 is Novak Djokovic and player 2 is Roger Federer. The analysis excludes two unscored markers. PointServer and PointWinner use the same player codes. RallyCount is the recorded shot count. P1DistanceRun and P2DistanceRun measure metres covered within a point. The explorer stores these distances as integer millimetres for summation. Displayed values are rounded independently.

The distances sum to 5,820.027 m for Federer and 5,630.183 m for Djokovic, slightly different from [reported figures](https://tn.com.ar/deportes/polideportivo/2019/07/14/novak-djokovic-roger-federer-en-wimbledon-el-super-tie-break-y-las-cifras-de-una-final-fuera-de-lo-comun/). Player positions, movement paths and speeds cannot be recovered from these columns.

Data extracts, derived tables, figures and analysis are shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Credit Jeff Sackmann for the underlying data and Valoria (Zhimin) Zhou for the analysis, indicate changes and retain this license for adaptations. The project used AI assistance for code and writing.
