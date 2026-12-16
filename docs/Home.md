---
tags: [index]
---
# Garagebox notes

Garagebox is "Letterboxd for used cars": log the cars you've owned, rate and review specific
model-years, and keep a public garage. These notes explain how it's built and why, in plain
language. Open this `docs/` folder as a vault in Obsidian to get the links and diagrams.

## Start here
- [[Plan]]: what v1 does, the schema at a glance, folder structure, build order
- [[Manual steps]]: things only you can do (Supabase project, keys, Google sign-in, Vercel)
- [[Architecture/Database schema]]: every table and why it exists
- [[Architecture/Security]]: who can read and change what (row-level security)
- [[Architecture/How a page gets its data]]: Supabase clients, caching, the data access layer

## Features
- [[Features/Vehicle seed]]: filling the database from the NHTSA vPIC API
- [[Features/Auth]]: email + Google sign-in
- [[Features/Search and vehicle pages]]: autocomplete, make / model / model-year pages
- [[Features/Logging a car]]: the ownership form
- [[Features/Profile and home]]: garages and the home page
- [[Features/Demo data]]: fake users and reviews for development

## Decisions and learning
- [[Decisions/Index|Decision log]]: short notes on each design choice
- [[Learning/Next.js 16.5 cheat sheet]]: how this version of Next.js works (it changed a lot)
- [[Learning/Glossary]]: RLS, migrations, server components and other jargon in one place
