#!/bin/bash
curl -X POST "http://localhost:3000/api/simulations/4/rerun" \
  -H "Content-Type: application/json" \
  -H "x-dev-mode: true" \
  -w "\nHTTP Status: %{http_code}\n"
