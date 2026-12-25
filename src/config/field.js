// Ukuran dalam meter. Titik nol di tengah lapangan, panjang pada sumbu X.
export const FIELD = {
  length: 30,
  width: 20,
  halfLength: 15,
  halfWidth: 10,
  lineWidth: 0.1,
  centerCircleRadius: 3,
  keeperArea: { depth: 4, width: 8 },
}

export const GOAL = {
  width: 4,
  height: 2,
  depth: 1.2,
  postRadius: 0.06,
}

export const BOARD = {
  height: 1,
  thickness: 0.14,
}

// Pembatas fisika yang tidak terlihat, supaya bola tetap di arena.
export const BARRIER = {
  height: 8,
  thickness: 1,
}
