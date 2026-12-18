# NestJS + React booking demo

A small booking app: sign up, pick a 30-minute time, cancel it. It shows how to get the hard part right: **when two people want the same time at the same moment, exactly one gets it.**

**Built with:** NestJS 12, React 19, TypeScript, Prisma 7, SQLite, Vite 8, Vitest

![Choosing a time on the left, your bookings on the right](docs/screenshot.jpg)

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
