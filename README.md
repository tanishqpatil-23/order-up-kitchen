# Order Up — Club Kitchen Pass

A diner ticket-rail task board for student clubs running live events. Tasks are orders, members are chefs, and finished work moves to Served.

## Live Demo
- https://tanishqpatil-23.github.io/order-up-kitchen/

## How to Run Locally
1. Clone or download this repository.
2. Open `index.html` in any browser (or run `npx serve .` inside the folder).

## Features
- Three-lane ticket rail (`To Do`, `In Progress`, `Served`) with drag-and-drop and tap buttons.
- Create, edit, and delete orders with blank/invalid field checks and overdue highlighting.
- Live totals, per-chef counts, search, and chef/priority filters.
- Group-chat line scanner that lets leads check which tasks to add.
- Saved in the browser with `localStorage`.

## Public APIs Used
- **Open-Meteo Weather Forecast API:** Checks rain probability 3 days out so the team knows whether to keep an outdoor booth or move inside SJT 204, with a loading message and `Retry` button if offline.
- **goQR QR Code API:** Turns any event signup URL into a scannable ticket QR code.
