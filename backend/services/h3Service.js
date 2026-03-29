const h3 = require('h3-js');

const RESOLUTION = 10; // ~15m radius hexagon, perfect for running territory

/**
 * Gets the H3 Index for a given coordinate
 */
const getH3Index = (lat, lng) => {
  return h3.latLngToCell(lat, lng, RESOLUTION);
};

/**
 * Given a polyline (array of {lat, lng} points representing a run),
 * calculate all the unique H3 cells the runner passed through.
 * Interpolates between points so we don't miss cells if GPS jumps slightly.
 */
const getCellsFromPath = (path) => {
  if (!path || path.length === 0) return [];
  
  const cells = new Set();
  
  for (let i = 0; i < path.length; i++) {
    cells.add(getH3Index(path[i].lat, path[i].lng));
    
    // Interpolate line between current point and previous point
    if (i > 0) {
      const prev = path[i - 1];
      const curr = path[i];
      // h3.gridPathCells can give the line of cells between two cells
      const prevCell = getH3Index(prev.lat, prev.lng);
      const currCell = getH3Index(curr.lat, curr.lng);
      try {
        const line = h3.gridPathCells(prevCell, currCell);
        line.forEach(c => cells.add(c));
      } catch (err) {
        // If points are wildly apart, h3 might throw an error.
        // We catch it and just rely on the sampled points.
        console.warn('H3 Line error between points:', err.message);
      }
    }
  }
  
  return Array.from(cells);
};

module.exports = {
  getH3Index,
  getCellsFromPath,
  RESOLUTION
};
