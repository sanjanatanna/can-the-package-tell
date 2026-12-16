"""Train the small random forest used by the website's "Try it" predictor.

It mirrors the notebook's main feature set (8 nutrients + 9 claim flags + has_any_label)
but is deliberately smaller (40 trees, depth 12) so it can run in a browser.
The full model and all reported results live in notebooks/B1-07-Final_Notebook.ipynb.

Usage:  python scripts/build_web_model.py   (from the repo root)
Writes: docs/assets/model.json
"""
import json
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split

products = pd.read_csv('data/Cleaned_Dataset_New.csv.gz', dtype={'code': str}, low_memory=False)

nutrients = ['energy-kcal_100g', 'fat_100g', 'saturated-fat_100g', 'carbohydrates_100g',
             'sugars_100g', 'fiber_100g', 'proteins_100g', 'sodium_mg_100g']
claim_words = {
    'claim_organic': 'Organic', 'claim_gluten_free': 'No gluten|gluten-free',
    'claim_non_gmo': 'No GMOs|Non GMO', 'claim_vegan': 'Vegan', 'claim_vegetarian': 'Vegetarian',
    'claim_kosher': 'Kosher', 'claim_no_artificial': 'No artificial|No colorings',
    'claim_no_preserv': 'No preservatives', 'claim_no_added_sugar': 'No added sugar|Low or no sugar',
}
labels = products['labels_en'].fillna('')
for col, words in claim_words.items():
    products[col] = labels.str.contains(words, case=False).astype(int)
products['has_any_label'] = products['labels_en'].notna().astype(int)
features = nutrients + list(claim_words) + ['has_any_label']

X = products[features]
y = products['is_upf']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
medians = X_train[nutrients].median()
X_train = X_train.fillna(medians)
X_test = X_test.fillna(medians)

rf = RandomForestClassifier(n_estimators=40, max_depth=12, min_samples_leaf=20,
                            n_jobs=-1, random_state=42)
rf.fit(X_train, y_train)
p = rf.predict_proba(X_test)[:, 1]
auc = roc_auc_score(y_test, p)
print(f'Web model test ROC AUC: {auc:.4f}')

# confusion counts on the held-out 20% at every cutoff, for the cutoff slider
yt = y_test.to_numpy()
curve = []
for t in np.round(np.arange(0.05, 0.96, 0.01), 2):
    pred = p >= t
    curve.append([float(t), int((pred & (yt == 1)).sum()), int((pred & (yt == 0)).sum()),
                  int((~pred & (yt == 1)).sum()), int((~pred & (yt == 0)).sum())])

trees = []
for est in rf.estimators_:
    t = est.tree_
    leaf = t.value[:, 0, :]
    prob = (leaf[:, 1] / leaf.sum(axis=1)).round(4)
    trees.append({'f': t.feature.tolist(), 't': np.round(t.threshold, 4).tolist(),
                  'l': t.children_left.tolist(), 'r': t.children_right.tolist(), 'p': prob.tolist()})

json.dump({'features': features, 'medians': medians.round(3).to_dict(), 'test_auc': round(auc, 4),
           'n_test': int(len(yt)), 'curve': curve, 'importances': dict(zip(features, rf.feature_importances_.round(4).tolist())),
           'trees': trees}, open('docs/assets/model.json', 'w'), separators=(',', ':'))
print('saved docs/assets/model.json')
