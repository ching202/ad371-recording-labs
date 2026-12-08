# Telemetry, Observability Pipelines, and Actionable Alerting

Canvas: https://canvas.seattlecolleges.edu/courses/46142/assignments/1033130

## Status
Implementation and local automated QA prepared with Codex on December 8, 2026. The required screen-and-webcam video is NOT recorded or submitted. Read the limitations below before presenting.

## Run
Requires Docker Desktop with Linux containers, PowerShell and Node.js 24. Open PowerShell in this folder.

```powershell
docker compose up -d --build
```

Open http://localhost:8080. Ports bind only to 127.0.0.1. Run one recording at a time. To stop this lab, run `docker compose stop`. Avoid deleting Docker volumes if you want to preserve the messaging evidence.

## Architecture

```text
Browser --> Express API --> structured JSON stdout (Docker log collection)
API /metrics --5-second scrape--> Prometheus --rule evaluation--> Alertmanager
Alertmanager --HTTP webhook--> app /alerts --> /notifications
Prometheus UI shows target health and INACTIVE / PENDING / FIRING
```

## AI disclosure and audit
OpenAI Codex generated the source, test harness and documentation from the Canvas requirements. The exact user prompt was: “Okay lets work on the 371 assignments that need recordings. Can you prepare everything so I just have to record?” The later organization instruction was to create per-assignment folders under Desktop/End Semester/AD371, excluding weekly updates. No separate copied sample prompt was submitted to another AI. See ../AI-DISCLOSURE.txt. The review and corrections below were performed with Codex, not independently by the student.

Review of the generated alert identified a noisy percentage-only design risk: a small number of requests can produce a large error fraction. The implemented rule requires at least 20 requests in one minute as well as >5% server errors sustained for 20 seconds. This is a lab threshold, not a production SLO burn-rate policy. Do not describe this as a historical personal production incident.

Audit: Pino JSON logs contain timestamp, level, method, route/path template, status_code, correlationId and error stack. Metrics use bounded method, route template and status labels; IDs stay in logs. Histogram buckets cover 5 ms to 5 seconds, and an active-request gauge is present. Monitoring endpoints do not inflate user API metrics. Prometheus scrapes every five seconds. Alertmanager groups notifications and delivers them to a local webhook; no email or Slack messages are sent. Docker collects logs locally; there is no full searchable central log platform or distributed tracing in this single-service lab.

## Actual QA results
Automated evidence verifies distinct request IDs, valid JSON logs and an ERROR stack, histogram metrics, Prometheus target UP, INACTIVE→PENDING→FIRING→INACTIVE, and receipt of a firing webhook. See evidence/qa-results.json and app.jsonl. /api/error intentionally returns a 500 on alternating calls; it is synthetic test behavior.

## Recording route
0:00–1:30 — Show the topology, app.mjs and alerts.yml. Explain the low-volume alert risk and minimum-traffic guard, plus bounded route labels and correlation IDs in logs.
1:30–3:00 — Open http://localhost:8080. Visit fast, slow and error endpoints. Run docker compose logs --tail 12 app. Show JSON fields and error stack. Open http://localhost:8080/metrics and http://localhost:9090/targets; point out histogram buckets and target UP.
3:00–5:15 — Open http://localhost:9090/alerts. In another terminal run node incident.mjs 65. Show the rule move from inactive to pending and firing. Open http://localhost:8080/notifications to show local delivery. Keep DevTools Network visible briefly to distinguish intentional 500s from normal 200s.
5:15–6:30 — After the error loop stops, show recovery (roughly one minute for the rolling window). Explain grouping, minimum traffic, an actionable runbook, and the need for low-traffic canaries in production. Finish within 5–7 minutes.

Use these as cues. Rehearse in your own words rather than reading a script verbatim. Show your webcam and screen throughout. Use the actual visible results, including any failures.

## Useful commands

```powershell
docker compose logs --tail 12 app
node incident.mjs 65
docker compose exec prometheus promtool check config /etc/prometheus/prometheus.yml
```

## Submission
Use SUBMISSION.txt after adding the real video URL and correcting timestamps to your recording. Local Docker is allowed, so no cloud deployment is required. The instructor can inspect the source in https://github.com/ching202/ad371-recording-labs/tree/main/week08-telemetry.

## References
- https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/
- https://sre.google/sre-book/monitoring-distributed-systems/

## Repeat the automated checks
Run `node verify.mjs` from this folder after starting the stack. This changes only demo data and writes fresh evidence; the messaging check briefly kills and restarts its worker. Run it before recording, not during your timed presentation.
