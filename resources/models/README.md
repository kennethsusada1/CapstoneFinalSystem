# LNA competency scoring

`competency_rubric.json` is the shared definition used by PHP, the assessment UI, and the Python training pipeline. The supported rating scale is 0 through 4. Decimal scores use the same boundaries; N/A is not a zero and is excluded.

| Score | Competency | Percentage band | Training need |
| --- | --- | --- | --- |
| 0 to below 2 | Not Demonstrated | 0–25% | High |
| 2 to below 3 | Basic | 26–50% | Moderate |
| 3 to below 4 | Intermediate | 51–75% | Low |
| 4 | Advanced | 76–100% | Minimal |

A valid supervisor rating takes precedence. An employee score is used when no valid supervisor score exists, and the result records which source was used. The highest assessed need determines the overall priority. High and moderate needs produce immediate training recommendations; low and minimal needs remain visible in competency results.

The percentage band describes assessed competency. It is not the model probability. The system does not invent an exact competency percentage within a band.

## Employee training recommendations

The employee recommendation output shows exactly one most suitable course from the latest supervisor-reviewed LNA (ordered by review time, then assessment ID). The model's highest-priority recommendation supplies the exact title, associated skills, competency results, and percentage. A newer review with low or minimal training need produces no immediate recommendation; it does not revive an older training need. Internal per-skill rankings remain available for analytics. The separate published-program catalog is a reference, not additional AI output.

The **AI-estimated training need** is the highest binary model probability among the rated skills mapped to that exact course in the selected review. It estimates training need, not attendance probability, a completion percentage, or the percentage of employees who will attend. Missing model estimates are shown as unavailable. Assessed competency bands continue to govern eligibility and priority.

The workflow remains LNA submission, supervisor review, training application, Secretariat processing, HRDC decision, training, and Learning Action Plan. The dashboard and recommendation page display the single current result. The application form still lists eligible reviewed LNAs and carries the exact selected course. Submission checks for an existing application for that LNA under an employee lock, preserving the original per-LNA application rule. Another LNA's matching course title does not block a new application. Existing records remain available for tracking; returned applications can be corrected and resubmitted.

## Model and training data

The demo generator produces 840 synthetic assessment profiles (168 employees over 2022–2026), expanded into 25,200 competency rows. Each row includes the supervisor score, competency level, percentage range, and training-need label. These outcome fields are excluded from predictors.

The exported artifact contains a binary logistic model for immediate training-need probability and a multinomial logistic model for high, moderate, low, and minimal need estimates. Models are trained on 2022–2025 and evaluated on 2026 before the final artifact is fitted on all rows. Assessed rubric levels determine training priority even when a model estimate differs.

```powershell
python -m pip install -r requirements-lna.txt
python scripts/generate_lna_demo_dataset.py --output demo-competency.csv
python scripts/train_lna_model.py --input demo-competency.csv --output resources/models/lna_logistic_model.json --model-version lna-logistic-competency-v2 --data-source synthetic --source-records 840
php artisan migrate --force
php artisan lna:refresh-analytics
```

The demo artifact remains marked synthetic and is enabled through `LNA_DEMO_MODE`. Database retraining exports the same rubric fields from supervisor-reviewed ratings. Changing the rubric requires a new version and retraining the artifact.

## Portal sample records

`php artisan db:seed --force` loads the demo only in local/testing environments or when `LNA_DEMO_MODE=true`. It creates the five role accounts, twelve additional synthetic employees, five years of sample IPCR history per additional employee, assessments covering all four competency bands, and linked training applications, L&D plans, and Learning Action Plans at different workflow stages. Reviewed samples use the active analytics service to calculate their results.

The standard role emails are `admin@smartld.test`, `secretariat@smartld.test`, `hrdc@smartld.test`, `supervisor@smartld.test`, and `employee@smartld.test`. Additional employees use `demo01@smartld.test` through `demo12@smartld.test`. All demo accounts initially use `password`.

The new workflow scenarios use stable identifiers and create-only records, so subsequent deployments preserve their workflow changes. The base account seeder resets the five standard demo passwords. Wasmer runs `php artisan app:prepare-deployment` to apply migrations, seed the database, and refresh analytics in sequence; refreshing analytics preserves recommendation statuses.

### Guided walkthrough accounts

All accounts below initially use `password` and are assigned to `supervisor@smartld.test`. Seeding creates these checkpoints once and preserves subsequent demo activity.

| Employee login | Name | Starting point / expected output |
| --- | --- | --- |
| `demo13@smartld.test` | Walkthrough Start | Submitted LNA, awaiting supervisor review. Use this employee for the full flow. |
| `demo14@smartld.test` | Walkthrough AI Result | Reviewed high training need; one Technical Writing and Presentation Skills Training recommendation with the active model's probability; no application yet. |
| `demo15@smartld.test` | Walkthrough HRDC | Submitted L&D plan and pending program decision. |
| `demo16@smartld.test` | Walkthrough Completed | Approved, attended, completed training at 100%; no LAP yet, so the employee can submit one. |
| `demo17@smartld.test` | Walkthrough Advanced | All applicable skills rated 4; minimal training need and no immediate training recommendation. |
| `demo18@smartld.test` | Walkthrough Ongoing | HRDC-approved activity at 50%, ready for a Secretariat training-monitor update. |

For the full flow, sign in as the supervisor and review **Walkthrough Start** under **LNA Reviews**. Confirm the sample skill ratings and save the review. Sign in as `demo13@smartld.test`, open **Recommendations**, and use **Apply now**. As the Secretariat, process that employee's request under **Applications**, confirm the catalog schedule, and create and submit the linked plan under **L&D Plans**. As HRDC, receive the plan and approve its proposed program. As the Secretariat, use **Training Monitor** to record 100% progress, completed status, and attendance. The employee can then submit a **Learning Action Plan**; the Secretariat receives it under **LAP Submissions**.
