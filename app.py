from flask import Flask, render_template, jsonify, request
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

app = Flask(__name__)

df = pd.read_csv("student_lifestyle_dataset.csv")

stress_map = {"Low": 1, "Moderate": 2, "High": 3}
df["StressLevelNumeric"] = df["StressLevel"].map(stress_map)

@app.route("/")
def dashboard():

    summary = df.describe().round(2).to_html(classes="table table-bordered table-striped")

    metrics = {
        "total_students": len(df),
        "avg_sleep": round(df["SleepHoursPerDay"].mean(), 2),
        "avg_study": round(df["StudyHoursPerDay"].mean(), 2),
        "avg_stress": round(df["StressLevelNumeric"].mean(), 2),
    }
    eval_metrics = _compute_regression_metrics()
    return render_template("dashboard.html", summary_table=summary, metrics=metrics, eval_metrics=eval_metrics)

@app.route("/api/sleep")
def api_sleep():
    return jsonify(df["SleepHoursPerDay"].tolist())

@app.route("/api/study_perf")
def api_study_perf():
    return jsonify({
        "study": df["StudyHoursPerDay"].tolist(),
        "grades": df["Grades"].tolist()
    })

@app.route("/api/stress_perf")
def api_stress_perf():
    return jsonify({
        "stress": df["StressLevelNumeric"].tolist(),
        "grades": df["Grades"].tolist()
    })

@app.route("/api/lifestyle_perf")
def api_lifestyle_perf():
    return jsonify({
        "study": df["StudyHoursPerDay"].tolist(),
        "sleep": df["SleepHoursPerDay"].tolist(),
        "grades": df["Grades"].tolist(),
        "stress": df["StressLevelNumeric"].tolist()
    })

X = df[["StudyHoursPerDay", "SleepHoursPerDay"]]
y = df["Grades"]

# Train/test split to evaluate generalization
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# Train model on the training data
model = LinearRegression()
model.fit(X_train, y_train)

def _compute_regression_metrics():
    """Compute MAE, MSE, and R^2 on the test split."""
    y_pred_test = model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred_test)
    mse = mean_squared_error(y_test, y_pred_test)
    r2 = r2_score(y_test, y_pred_test)
    return {
        "mae": round(float(mae), 4),
        "mse": round(float(mse), 4),
        "r2": round(float(r2), 4),
    }

@app.route("/api/ml_predictions")
def api_ml_predictions():
    predictions = model.predict(X)
    
    return jsonify({
        "actual": y.tolist(),
        "predicted": predictions.tolist(),
        "study_hours": df["StudyHoursPerDay"].tolist(),
        "sleep_hours": df["SleepHoursPerDay"].tolist(),
        "residuals": (y - predictions).tolist()
    })

@app.route("/api/metrics")
def api_metrics():
    """Return regression evaluation metrics on the test set."""
    return jsonify(_compute_regression_metrics())
    
@app.route("/api/predict_grade", methods=["POST"])
def api_predict_grade():
    data = request.json
    study_hours = float(data.get("study_hours", 0))
    sleep_hours = float(data.get("sleep_hours", 0))
    prediction = model.predict([[study_hours, sleep_hours]])
    grade = max(0, min(10, prediction[0]))
    
    return jsonify({
        "predicted_grade": round(grade, 2)
    })

if __name__ == "__main__":
    app.run(debug=True)