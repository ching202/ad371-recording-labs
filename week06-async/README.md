# Asynchronous Integration: REST API & Message Queue Decoupling

Canvas: https://canvas.seattlecolleges.edu/courses/46142/assignments/1033122

## Status
Implementation and local automated QA prepared with Codex on December 8, 2026. The required screen-and-webcam video is NOT recorded or submitted. Read the limitations below before presenting.

## Run
Requires Docker Desktop with Linux containers, PowerShell and Node.js 24. Open PowerShell in this folder.

```powershell
docker compose up -d --build
```

Open http://localhost:8060. Ports bind only to 127.0.0.1. Run one recording at a time. To stop this lab, run `docker compose stop`. Avoid deleting Docker volumes if you want to preserve the messaging evidence.

## Architecture

```text
Browser --HTTP POST--> Express API --persistent AMQP publish + confirm--> RabbitMQ
RabbitMQ --manual delivery--> Worker --atomic effect + completed marker--> Redis
Worker --ACK after commit--> RabbitMQ
Browser --HTTP GET /api/jobs/:id--> API --> Redis
Permanent failure --NACK without requeue--> Dead-letter queue
```

## AI disclosure and audit
OpenAI Codex generated the source, test harness and documentation from the Canvas requirements. The exact user prompt was: “Okay lets work on the 371 assignments that need recordings. Can you prepare everything so I just have to record?” The later organization instruction was to create per-assignment folders under Desktop/End Semester/AD371, excluding weekly updates. No separate copied sample prompt was submitted to another AI. See ../AI-DISCLOSURE.txt. The review and corrections below were performed with Codex, not independently by the student.

The initial generated common.mjs treats every connection close as fatal, including deliberate shutdown from the duplicate-delivery test. The test failed with exit code 1 despite successful publication. The harness now removes the close listener before deliberate shutdown. This was a real test failure found during preparation, not a historical student correction.

Messaging audit: real external RabbitMQ; durable queue and persistent messages; publisher confirms before 202; prefetch=1; explicit ACK only after an atomic Redis effect/completion update; transient NACK/requeue; bounded processing attempts; permanent NACK routes to DLQ. Never claim an exactly-once network delivery guarantee. The effect in this example is a Redis completion counter, not an external email/payment. The producer write and broker publish are not one distributed transaction: a lost confirmation returns 503 with publish_unknown and a job ID. A production design should add an outbox/reconciliation strategy.

## Actual QA results
Automated tests verified a five-job burst (four ready, one unacknowledged), worker SIGKILL recovery, two new accepted jobs with the worker stopped, completion of all seven jobs, one transient retry, DLQ isolation, and unchanged effect count after duplicate redelivery. See evidence/qa-results.json and worker.log. The successful CLI sample returned 202 in 98.3 ms; another browser sample took 108.3 ms. Therefore the strict <100 ms target is not consistently demonstrated. This is nonblocking relative to the four-second worker delay, but do not claim every response meets 100 ms.

## Recording route
0:00–1:30 — Show this README architecture and common.mjs / worker.mjs. Explain durable publish confirms versus consumer ACK. Disclose Codex assistance and the actual shutdown-test defect. Explain duplicate protection and DLQ.
1:30–3:15 — Open http://localhost:8060. Open browser DevTools > Network. Click Submit one job. Point out POST 202, job ID, measured response time, then GET polling and completed state after about four seconds. Explain that network time varies.
3:15–4:00 — Click Submit 5 jobs. In another PowerShell terminal run: docker compose exec broker rabbitmqctl list_queues name messages_ready messages_unacknowledged
4:00–5:15 — Run docker compose kill -s SIGKILL worker. Submit two jobs while it is stopped. Show queued status. Run docker compose start worker. Show completion and run docker compose logs --tail 20 worker to show ACK and redelivery.
5:15–6:30 — Explain burst buffering and failure isolation, plus eventual consistency and broker operations. Explain the producer/status atomicity limitation. Finish between 5:00 and 7:00.

Use these as cues. Rehearse in your own words rather than reading a script verbatim. Show your webcam and screen throughout. Use the actual visible results, including any failures.

## Useful commands

```powershell
docker compose exec broker rabbitmqctl list_queues name messages_ready messages_unacknowledged
docker compose kill -s SIGKILL worker
docker compose start worker
docker compose logs --tail 20 worker
```

## Submission
Use SUBMISSION.txt after adding the real video URL and correcting timestamps to your recording. Local Docker is allowed, so no cloud deployment is required. The instructor can inspect the source in https://github.com/ching202/ad371-recording-labs/tree/main/week06-async.

## References
- https://www.rabbitmq.com/docs/confirms
- https://www.rabbitmq.com/tutorials/tutorial-two-python

## Repeat the automated checks
Run `node verify.mjs` from this folder after starting the stack. This changes only demo data and writes fresh evidence; the messaging check briefly kills and restarts its worker. Run it before recording, not during your timed presentation.
