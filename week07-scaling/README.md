# Performance & Elasticity: Caching Strategies and Dynamic Auto-Scaling

Canvas: https://canvas.seattlecolleges.edu/courses/46142/assignments/1033128

## Status
Implementation and local automated QA prepared with Codex on December 8, 2026. The required screen-and-webcam video is NOT recorded or submitted. Read the limitations below before presenting.

## Run
Requires Docker Desktop with Linux containers, PowerShell and Node.js 24. Open PowerShell in this folder.

```powershell
docker compose up -d --build --scale app=2
```

Open http://localhost:8070. Ports bind only to 127.0.0.1. Run one recording at a time. To stop this lab, run `docker compose stop`. Avoid deleting Docker volumes if you want to preserve the messaging evidence.

## Architecture

```text
Client --HTTP--> Dynamic gateway --Docker DNS--> App replicas (2 to 4)
All replicas --GET / SET EX 60--> Shared Redis cache
Host controller --docker stats CPU--> policy --docker compose scale--> replicas
Load generator --> /api/compute (uncacheable CPU work)
```

## AI disclosure and audit
OpenAI Codex generated the source, test harness and documentation from the Canvas requirements. The exact user prompt was: “Okay lets work on the 371 assignments that need recordings. Can you prepare everything so I just have to record?” The later organization instruction was to create per-assignment folders under Desktop/End Semester/AD371, excluding weekly updates. No separate copied sample prompt was submitted to another AI. See ../AI-DISCLOSURE.txt. The review and corrections below were performed with Codex, not independently by the student.

The first generated gateway sent requests directly to newly discovered container addresses. The initial 65-second load test produced 4,679 successes and 8 failures during scale transitions. The revised gateway retries connection failures for these read-only GET endpoints with a short delay and fresh Docker DNS. The 60-second retest produced 4,192 successes and zero failures. These are actual preparation results. Do not claim zero downtime for arbitrary state-changing requests.

Cache audit: external Redis shared across replicas; explicit 60-second expiration; X-Cache and X-Replica headers; bounded ID format; Redis memory cap with LRU eviction. The API serves uncached data if Redis is unavailable. The lab does not implement stampede protection.

Autoscaler uses Option B from the rubric (Docker Compose controller), not Kubernetes HPA. Each app has a 0.5 CPU cap and 128 MB limit. Docker CPU percentage is relative to one host core, so a 20% threshold is about 40% of the half-core cap. Scale up by one after at least 15 seconds between changes. Scale down one replica after 30 seconds continuously below 8%, never below two. Maximum four. The controller runs on the host, avoiding a Docker socket inside an exposed web container.

## Actual QA results
See evidence/cache-results.json: miss 563.4 ms; shared hits 7.0, 8.3, 5.8 ms on different replicas; TTL decreased from 60 to 57 seconds. See scaling.jsonl: automatic 2→3→4 under approximately 49% per-container Docker CPU, then 4→3→2 after load and cooldown. See load-results.json: 4,192 successful requests, zero failed requests in the revised 60-second run. These are local-machine results, not a cloud performance guarantee.

## Recording route
0:00–1:30 — Show architecture and audit. Explain why the shared Redis cache survives changes in the app pool and why local Maps would not. Describe the actual gateway transition bug and correction.
1:30–3:00 — In PowerShell run curl.exe -i -w "Time: %{time_total}s" http://localhost:8070/api/data/recording1 twice. Use a new key each rehearsal. Compare X-Cache MISS/HIT and times. Run docker compose exec redis redis-cli TTL data:recording1 twice a few seconds apart.
3:00–5:00 — In terminal A run powershell -ExecutionPolicy Bypass -File .\autoscale.ps1 -Seconds 180. In terminal B run node load.mjs 60 10. Show live CPU decisions and docker compose ps. The count should grow from two toward four without manually issuing a scale command.
5:00–6:30 — Stop/finish the load and show the cooldown holds capacity, then scales back to two. Explain caching reduces repeated work while autoscaling handles uncacheable bursts. If your machine is slower, start the load earlier and use the waiting time to explain the policy. Finish within 5–7 minutes.

Use these as cues. Rehearse in your own words rather than reading a script verbatim. Show your webcam and screen throughout. Use the actual visible results, including any failures.

## Useful commands

```powershell
curl.exe -i -w "Time: %{time_total}s" http://localhost:8070/api/data/recording1
docker compose exec redis redis-cli TTL data:recording1
powershell -ExecutionPolicy Bypass -File .\autoscale.ps1 -Seconds 180
node load.mjs 60 10
docker compose ps
```

## Submission
Use SUBMISSION.txt after adding the real video URL and correcting timestamps to your recording. Local Docker is allowed, so no cloud deployment is required. The instructor can inspect the source in https://github.com/ching202/ad371-recording-labs/tree/main/week07-scaling.

## References
- https://redis.io/docs/latest/develop/use-cases/cache-aside/
- https://redis.io/docs/latest/commands/set/

## Repeat the automated checks
Run `node verify.mjs` from this folder after starting the stack. This changes only demo data and writes fresh evidence; the messaging check briefly kills and restarts its worker. Run it before recording, not during your timed presentation.
