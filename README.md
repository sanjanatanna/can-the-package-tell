<div align="center">

# 🥫 Can the Package Tell?
### Predicting ultra-processed foods from Nutrition Facts and front-of-package claims

**BA810 Supervised Machine Learning · Fall 2026 · Team B1-07**
Filip Handjiski · Sanjana Tanna · Alice Yen · Muhammad Rafi

[**🌐 Interactive website**](https://sanjanatanna.github.io/can-the-package-tell/) ·
[**📓 Notebook (web)**](https://sanjanatanna.github.io/can-the-package-tell/notebook.html) ·
[**📊 Slides**](reports/B1_07_Presentation.pptx) ·
[**📄 PDF report**](reports/B1-07-Final_Notebook.pdf)

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML-F7931E?logo=scikitlearn&logoColor=white)
![Data](https://img.shields.io/badge/data-Open%20Food%20Facts-2ea44f)
![Test ROC AUC](https://img.shields.io/badge/test%20ROC%20AUC-0.922-blue)

</div>

---

## 🔎 The question

> **Can the Nutrition Facts panel and front-of-package claims alone tell whether a U.S. grocery product is ultra-processed (NOVA group 4), without its ingredient list?**

NOVA can only be assigned from a full ingredient list, and **60% of U.S. products in Open Food Facts (~604,000)** don't have one. Every package does show Nutrition Facts, and many carry claims such as "Organic". So we framed a **binary classification** task on **372,669 products** (70.1% ultra-processed), using **8 nutrients per 100 g + 10 claim features**.

## 🏆 Headline results

| | |
|:--|:--|
| **Final model** | Random forest (100 trees, `max_depth=20`), nutrients + claims |
| **Test ROC AUC** | **0.922** (95% bootstrap CI 0.920–0.924), cross-validated 0.918 |
| **UPF caught** at the cost-tuned cutoff (0.34) | **98.3%** |
| **Average error cost** (3:1 matrix) vs. always predicting UPF | **−39%** |
| **Brand split** (unseen brands) | 0.918 → 0.910, so it isn't memorizing brands |

<details>
<summary><b>📊 All models (5-fold cross-validated, training set)</b></summary>

| Model | ROC AUC | Balanced acc. |
|:--|:--:|:--:|
| Majority-class baseline | 0.500 | 0.500 |
| Naive Bayes | 0.718 | 0.579 |
| Logistic regression (nutrients + claims) | 0.760 | 0.631 |
| SVM, RBF kernel (20k sample) | 0.816 | 0.702 |
| Neural network, MLP (50k sample) | 0.840 | 0.729 |
| k-NN, k = 15 (50k sample) | 0.855 | 0.743 |
| Decision tree, pruned | 0.860 | 0.789 |
| Gradient boosting | 0.900 | 0.788 |
| **Random forest** | **0.918** | **0.803** |

</details>

<details>
<summary><b>🧾 Final test confusion matrix (74,534 unseen products, cutoff 0.34)</b></summary>

| | Predicted not UPF | Predicted UPF |
|:--|--:|--:|
| **Actually not UPF** | 11,476 ✅ | 10,802 ⚠️ false alarm |
| **Actually UPF** | 901 ❌ missed | 51,355 ✅ |

</details>

## 💡 Key findings

- **The package says a lot.** Nutrition Facts plus claims alone reach a ROC AUC above 0.9.
- **It's non-linear.** Tree ensembles beat linear models by ~0.15 AUC. Fat and protein *rise then fall*: oils, nuts and plain meat are fatty but not ultra-processed.
- **Sodium and sugar matter most.** Claims add little, and some mislead: **82%** of "No artificial flavors" products are ultra-processed, against **38%** of "Organic" ones.
- **Cutoffs should follow costs.** With a 3:1 cost for missing a UPF product, `class_weight='balanced'` made things *worse* (cost 0.415). Threshold tuning or cost weights brought the cost down to ~0.20.
- **The log transform was the biggest single gain** for logistic regression (0.707 → 0.771).

<p align="center">
  <img src="docs/assets/figures/fig01.png" width="48%" alt="UPF rate by claim">
  <img src="docs/assets/figures/fig14.png" width="44%" alt="ROC curves">
</p>
<p align="center">
  <img src="docs/assets/figures/fig21.png" width="92%" alt="Partial dependence">
</p>

## 🌐 The interactive website

The [`docs/`](docs) folder is a self-contained site, published with GitHub Pages:

- **Try it yourself:** enter a product's label values (or pick a preset like *cola* or *olive oil*) and an in-browser random forest scores it live.
- **Cutoff explorer:** drag the cutoff and watch the confusion matrix, recall and 3:1 cost update.
- **Model leaderboard:** switch between ROC AUC and balanced accuracy, and compare random-split with brand-split scores.
- **Claim explorer, pipeline walkthrough, and a gallery of all 23 notebook figures** with a lightbox.
- **🖍 Highlighter:** press **H** (or the button at the bottom right), then select any text to highlight it in yellow, green or pink. Highlights are saved in your browser and can be listed, jumped to, copied or cleared. It also works on the notebook page.
- Dark mode, and a code show/hide toggle on the notebook page.

## 🗂 Repository structure

```
├── notebooks/
│   └── B1-07-Final_Notebook.ipynb     # full analysis: cleaning → models → final test
├── reports/
│   ├── B1-07-Final_Notebook.pdf       # submitted PDF
│   ├── B1_07_Presentation.pptx        # final presentation (14 slides)
│   └── Project_Proposal.docx          # project proposal
├── data/
│   └── Cleaned_Dataset_New.csv.gz     # 372,669 rows × 18 cols (gzip, 16 MB)
├── scripts/
│   └── build_web_model.py             # trains the small in-browser model → docs/assets/model.json
└── docs/                              # GitHub Pages website
    ├── index.html                     # interactive project page
    ├── notebook.html                  # rendered notebook (+ highlighter, code toggle)
    └── assets/                        # css, js, model.json, figures/
```

## ▶️ Run it yourself

```bash
pip install pandas numpy scikit-learn matplotlib seaborn scikit-optimize jupyter
jupyter notebook notebooks/B1-07-Final_Notebook.ipynb
```

The notebook was written for Google Colab with the team's shared Drive folder. To run it locally, set `team_folder` to this repo's `data/` folder and read the cleaned file with `pd.read_csv('data/Cleaned_Dataset_New.csv.gz', dtype={'code': str})` (pandas reads `.gz` directly). Sections 3–5 rebuild the cleaned data from the raw 1.4 GB Open Food Facts export ([download](https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz)), which is not stored in this repo.

To rebuild the website's demo model:

```bash
python scripts/build_web_model.py      # from the repo root, writes docs/assets/model.json
```

To view the website locally: `cd docs && python -m http.server`, then open http://localhost:8000.

## 🧰 Methods

Stratified 80/20 split · 5-fold stratified CV · GroupKFold brand split · `ColumnTransformer` pipeline (median imputation, `log1p`, scaling) · logistic regression (Ridge/Lasso) · k-NN · Naive Bayes · cost-complexity pruned tree · random forest · histogram gradient boosting · SVM (linear/RBF) · MLP · soft voting · grid / random / halving / Bayesian search · iterative imputation · class weights vs. `TunedThresholdClassifierCV` · bootstrap CI · permutation importance · partial dependence · error analysis.

## 👥 Team

| Member | Led | Reviewed |
|:--|:--|:--|
| Filip Handjiski | Data loading, cleaning, descriptive analysis | Rafi's features & pipeline |
| Muhammad Rafi | Features, splits, shared pipeline, linear models, k-NN, Naive Bayes | Alice's tree models & tuning |
| Alice Yen | Decision tree, random forest, boosting, SVM, MLP, search methods | Sanjana's experiments |
| Sanjana Tanna | Missing-value & leakage experiments, costs, final test, interpretation | Filip's cleaning |

## 📚 Data & license

Data: [Open Food Facts](https://world.openfoodfacts.org/), downloaded November 4, 2026, under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/). NOVA classification: Monteiro et al. (2016). The full reference list is in Section 17 of the notebook.
