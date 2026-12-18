# NestJS + React booking demo

A small booking app: sign up, pick a 30-minute time, cancel it. It shows how to get the hard part right: **when two people want the same time at the same moment, exactly one gets it.**

![NestJS 12](https://img.shields.io/badge/NestJS-12-14271f) ![React 19](https://img.shields.io/badge/React-19-14271f) ![TypeScript](https://img.shields.io/badge/TypeScript-6-14271f) ![Prisma 7](https://img.shields.io/badge/Prisma-7-14271f) [![29 tests](https://img.shields.io/github/actions/workflow/status/nileshkushvaha/nestjs-react-booking-demo/tests.yml?branch=main&label=29%20tests)](https://github.com/nileshkushvaha/nestjs-react-booking-demo/actions/workflows/tests.yml) [![MIT licence](https://img.shields.io/badge/licence-MIT-1d5141)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dark.png">
  <img src="docs/light.png" alt="An open office diary. Left page: two weeks of days and the times of Monday, some crossed out and one highlighted as yours. Right page: your two bookings.">
</picture>

- **Fair:** a time can have only one booking, even if five people ask at once
- **Private:** others see that a time is taken, never by whom
- **Clear:** your own times are highlighted, taken ones are crossed out
- **Easy to try:** no database to install, and it works on a phone and in dark mode

## Run it

You need Node.js 22.12 or newer. There is no database to install.

```bash
git clone https://github.com/nileshkushvaha/nestjs-react-booking-demo.git
cd nestjs-react-booking-demo
npm run setup
npm run dev
```

Open http://localhost:5173 when the terminal says "Nest application successfully started". Create two accounts in two browsers to see a time get taken.

## Why two people cannot book the same time

The common mistake is to ask "is this time free?" and then save the booking. Two requests can both get "yes" before either one saves.

Here the app never asks. The booking time is a unique column, so the database accepts the first booking and refuses the rest. The app turns that refusal into a clear message and reloads the times.

- The rule: [`api/prisma/schema.prisma`](api/prisma/schema.prisma)
- The booking: [`api/src/bookings/bookings.controller.ts`](api/src/bookings/bookings.controller.ts)
- The proof, five people and one time: [`api/test/api.test.ts`](api/test/api.test.ts)

## What else it takes care of

| Problem | What the app does |
| --- | --- |
| Someone sends a time that is not on offer | The server checks it against the opening hours, not only the screen |
| Someone tries to cancel another person's booking | The owner is part of the query, so it answers "not found" |
| Others can see who booked | They only see that the time is taken |
| A script on the page tries to steal the login | The session is in an `HttpOnly` cookie that scripts cannot read |
| Stolen password list | Passwords are stored as salted scrypt hashes |
| Password guessing | Ten tries a minute, and the same answer for a wrong password and an unknown email |
| The visitor is in another country | Every time is shown in India time, and the screen says so |

## Where things are

```text
api/src/auth        Sign up, sign in, the session check
api/src/bookings    Opening hours, free times, book and cancel
api/test            Tests against the real app and a real database file
web/src             The React screens
```

## Tests

```bash
npm test
npm run lint
```

The API tests run the real app with a real database file. They cover five people booking one time, other people's bookings, sign-in limits and made-up times.

## Before you use this in production

This is a teaching example. A real booking system also needs:

- email confirmation, password reset and reminder emails
- a limit on how many times one person can hold
- sessions you can end from the server (here, signing out removes the cookie from that browser only)
- `NODE_ENV=production` and HTTPS, so that the cookie is sent only over a secure connection
- Express's `trust proxy` setting when it runs behind nginx or a load balancer, so that the rate limit sees each visitor's own address
- PostgreSQL or MySQL if it runs on more than one server. The unique column works the same way there.

---

Built by [Nilesh Kushvaha](https://nileshkushvaha.com), founder of [Cloudsoft Zone](https://www.cloudsoftzone.com).

**Need a web app built or fixed?** [Tell me about it](https://nileshkushvaha.com/#contact).
