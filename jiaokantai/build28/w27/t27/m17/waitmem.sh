#!/bin/bash
for i in $(seq 1 60); do a=$(free -m | awk '/Mem:/{print $7}'); [ "$a" -ge 3500 ] && { echo "avail $a"; exit 0; }; echo "wait $a"; sleep 30; done; exit 1
