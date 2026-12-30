# Tennis stroke patterns

Valoria (Zhimin) Zhou · Wimbledon 2019 men’s final

## Open the analysis

Extract the complete ZIP. Open strokes.html in a browser, or open Tennis_Stroke_Patterns.ipynb in Jupyter. The HTML and notebook outputs are available offline. The figures are projected measurements of a small subject in a single broadcast view.

For a fresh notebook run, install Python 3.12 and run `python -m pip install -r requirements.txt` followed by `jupyter lab`. Keep both CSV files and examples.json next to the notebook. The notebook includes the core functions from methods.py. Restart the kernel and run all cells.

## Match clips

Select a stroke and player, or choose Key points for three fifth-set replays. On the website, Wimbledon HD opens a timed excerpt of [Wimbledon’s official broadcast](https://www.youtube.com/watch?v=TUikJi0Qhhw). YouTube offers up to 1080p and chooses the initial quality. Open on YouTube starts the full match at the same time and continues beyond the excerpt. The HD stream requires an internet connection. The ZIP contains its timing index in hd-replays.csv.

The [research video index](https://github.com/jhong93/spot/blob/main/data/tennis/videos.csv) identifies the same upload at 25 fps. Add the clip’s source frame to the event’s local frame and divide by 25 for the broadcast time in seconds. The HD segments include lead-in and follow-through. YouTube may seek to a nearby keyframe.

Ball guide opens the 144p research footage at quarter speed and works offline. Choose a shot or bounce to pause at the corresponding frame, or step forward and back. Turn off Estimated path to inspect the original footage. The extracted HTML defaults to this view and has direct links to the online broadcast.

Each 25 fps excerpt in replays/ is a short silent cut from a matching original in Tennis-Match-Clips.zip. The archive includes 11 source MP4s and shots.json, which lists the source hashes, frame boundaries, annotated shot and bounce times and hand-placed screen coordinates. The overlay uses a stylized curve through the estimated locations. It shows direction and timing, with no claim that every location is measured. The low resolution rules out reliable continuous ball tracking, line calls, spin and speed estimates.

## Visual comparisons

Open strokes.html and choose a stroke. The first two panels show the same phase of two observed strokes. Show match stills reveals the original frames at matching coordinates. Full court opens the uncropped image. The third panel aligns the hip midpoints and divides by the median shoulder-to-hip distance in each stroke. The figures below show the same pair at three phases. The sources for the individual strokes are linked below the diagrams.

I used the 17 COCO joint estimates and kept the −160, 0 and +160 ms frames in cleaned non-return events. I required wrist and ankle scores of at least 0.18 at all three phases. Volleys are restricted to backhand volleys. The eligible pools for Federer and Djokovic respectively contain 40 and 155 backhands, 71 and 95 forehands, 15 and 42 serves, 7 and 2 backhand volleys. The pools for the charts have different criteria.

For display I required limb scores of 0.22 and used dashed lines below 0.25. For groundstrokes I also required a projected gap of 0.35 torso lengths between ankles in the featured frame. For serves I required a vertical wrist gap of more than one torso length at the stroke mark with the right wrist higher. Within each pool I took the component-wise median location of each joint at each phase. I selected the display candidate with the smallest mean 2D distance from those medians across shoulders, elbows, wrists, hips, knees and ankles. Wrists and elbows count twice. A selected stroke can differ from a median, and some arms can overlap even when estimated confidence is high. Only one Federer serve and one Djokovic backhand volley passed all the display criteria.

The three tactical frames come from clips 377243, 377792 and 443166 at zero-based frames 150, 177 and 452. They illustrate points 359, 360 and 421 in the fifth set and are independent of the pose filter. The first was excluded from the pose analysis. Consult the [chart](https://www.tennisabstract.com/charting/20190714-M-Wimbledon-F-Roger_Federer-Novak_Djokovic.html) and [Tennis.com account](https://www.tennis.com/news/articles/the-day-after-how-djokovic-and-federer-played-the-crucial-points).

The separate technique.html simulator uses hand-designed, generic 3D models. It reads no player coordinates or match images. The models use six pose keys, interpolation and two-segment inverse kinematics. Their timing and form are illustrative.

## Rebuild measurements from video

Reprocessing the video is optional. The package includes measurements, code, stills and the 11 featured clips. The full set of 363 videos and model weights must be acquired separately for a fresh run. Use source materials under their respective terms.

From the pipeline subdirectory, run these commands in order in the same Python environment. The first and last steps use the internet. Leave enough space for approximately 160 MB of source clips, a 54 MB model, temporary pose files and the full tournament annotations.

1. `python -m pip install onnxruntime==1.32.0 opencv-python-headless==5.1.0.95`
2. `python prep_media.py` downloads the publicly accessible test labels, 363 listed match clips and RTMPose-m model and verifies SHA-256 hashes.
3. `python tracking.py` locates the near subject and estimates poses at 80 ms intervals. A completed pose file is reused on repeat runs. Use a fresh poses folder after changing the pipeline.
4. `python summarize.py` generates motion.csv with the player assignment, event metadata and unfiltered frame measurements.
5. `python validation.py` checks server identity using the Match Charting Project and generates server_checks.csv.

To analyze your rerun, copy the two new CSV files into the folder with the notebook and run all cells again. The packaged HTML contains the original results. The aggregation and page-generation sources are included in pipeline. Run `python plates.py` in pipeline after replacing the parent folder’s motion.csv to regenerate examples.json from the pose files. Run `python stats.py` there to regenerate curves.json and the offline page. If a different model or source produces different selected strokes, the original stills will no longer match. Check the event IDs before using the images.

## Interpretation and coverage

Of 363 clips, 324 contributed 850 near-side events with identifiable players and eligible labels. I inferred the player from the scoreboard's service marker and the serve annotation. Four clips lack an opening serve marker. Other exclusions can result from unclear score graphics or absence of a qualifying swing. Exact post-serve sequence matches independently confirmed the server in 79 clips. This check favors longer rallies and does not establish correctness for every clip.

Each row in motion.csv is one frame relative to an event identified by clip (source start frame) and frame (clip-relative stroke anchor). The files use zero-based frame indices. The field ms is relative time in milliseconds. The gap_ms field is time since the preceding opposing non-serve swing. The stroke and side fields follow the annotations, and role separates serves, returns and later shots. Distances in the input table use pixels. Wrist height is positive above the shoulder midpoint. Wrist separation is Euclidean and ankle separation is horizontal. The score fields record uncalibrated model or screening values. The notebook divides distances by the median projected torso length within a stroke.

Visibility rules leave 787 eligible events in 307 clips. Each metric has a separate denominator. Overlapping hands, blurred frames, camera angle, near-side selection, multiple strokes from one point and differences in the shots players faced can all affect these results. Intervals between opponent and player swings include ball flight. They cannot specify when the player perceived or reacted to a shot.

## Credit

- James Hong, Haotian Zhang, Michaël Gharbi, Matthew Fisher and Kayvon Fatahalian. [Spotting Temporally Precise, Fine-Grained Events in Video](https://github.com/jhong93/spot), ECCV 2022. [OpenSportsLab tennis localization](https://huggingface.co/datasets/OpenSportsLab/soccernetpro-localization-tennis) provided the resized clips and annotations. Its dataset card lists AGPL-3.0.
- [RTMPose](https://arxiv.org/abs/2303.07399) by Jiang et al. [ONNX model](https://huggingface.co/bukuroo/RTMPose-ONNX) distributed by bukuroo.
- [Tennis Abstract Match Charting Project](https://github.com/JeffSackmann/tennis_MatchChartingProject) by Jeff Sackmann and contributors, chart by Zindaras. The independent server check selects and compares fields from their data. The chart-derived check table is shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- The ATP Tour’s player bios document [Federer’s one-handed backhand](https://www.atptour.com/-/media/files/media-guide/2020/2020-atp-media-guide-player-bios-e-to-k.pdf) and [Djokovic’s two-handed backhand](https://www.atptour.com/-/media/files/media-guide/2025/2025-atp-media-guide-player-bios-birthdays.pdf).

Project prepared with AI assistance.
