# Homecheck

A guided security checkup for a home network. Start with a phone update, protect your email, and test a file restore from backup. Twelve cards move from everyday tasks to Wi-Fi, recovery, and remote access.

To try the checkup, use the local instructions below or enable GitHub Pages for your copy.

Each card explains why the check matters, gives practical steps, and describes what success looks like. Mark a card done or skip it for later. **View all checks** lets you revisit any card and change its status. Progress is reported as completed and skipped counts. The user confirms each task.

## Privacy and scope

Progress is saved in local storage on the current browser. There are no accounts, analytics, external fonts, or third-party scripts. On arrival the page checks its protocol, reachability, and clock agreement with a same-origin HEAD request. The expandable Automatic checks panel offers separate user-triggered checks for browser major version (Google or Mozilla), a harmless filtering test (Cloudflare), and historical public-address records (ipify and Shodan InternetDB). External results stay in page memory. It does not assess other devices, incoming connections, or overall network security. External references open on request.

## Run locally

From this directory, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ in a browser. No build step or dependencies are required. For GitHub Pages, publish the root of the main branch.

## Project

This independent implementation was inspired by the home-security education concept in [Lock It Down](https://mikeiem.github.io/Lock-It-Down/). All interface code and card text here were written for Homecheck. The cards link to guidance from the FTC and CISA.
