import { FIELD } from './field'

const apron = { x: 4, z: 3.5 }
const stands = {
  innerX: FIELD.halfLength + apron.x,
  innerZ: FIELD.halfWidth + apron.z,
  rows: 10,
  rowDepth: 0.85,
  rowRise: 0.45,
  frontHeight: 1.2,
  seatSpacing: 0.56,
  aisleEvery: 9,
  aisleWidth: 1.2,
}
const concourseDepth = 3
const standsDepth = stands.rows * stands.rowDepth

export const STADIUM = {
  stands,
  concourseDepth,
  standsTop: stands.frontHeight + stands.rows * stands.rowRise,
  // Setengah ukuran ruang dalam gedung.
  hallX: stands.innerX + standsDepth + concourseDepth,
  hallZ: stands.innerZ + standsDepth + concourseDepth,
  roofHeight: 16,
  trussHeight: 14,
  trussSpacing: 6,
  lampHeight: 13.6,
  lampRowZ: 8.5,
}
