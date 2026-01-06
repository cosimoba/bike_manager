import { create } from 'xmlbuilder2'

/**
 * Generate a GPX file from route data
 */
export function generateGPX({ name, coordinates, description = '' }) {
  const gpx = create({ version: '1.0', encoding: 'UTF-8' })
    .ele('gpx', {
      version: '1.1',
      creator: 'Bike Manager',
      xmlns: 'http://www.topografix.com/GPX/1/1',
      'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
      'xsi:schemaLocation': 'http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd'
    })

  // Metadata
  gpx.ele('metadata')
    .ele('name').txt(name).up()
    .ele('desc').txt(description || `Percorso ciclabile generato da Bike Manager`).up()
    .ele('author')
      .ele('name').txt('Bike Manager').up()
    .up()
    .ele('time').txt(new Date().toISOString()).up()

  // Track
  const trk = gpx.ele('trk')
  trk.ele('name').txt(name)
  trk.ele('type').txt('Cycling')

  // Track segment with points
  const trkseg = trk.ele('trkseg')

  for (const coord of coordinates) {
    const trkpt = trkseg.ele('trkpt', {
      lat: coord.lat.toFixed(6),
      lon: coord.lng.toFixed(6)
    })

    // Add elevation if available
    if (coord.elevation !== undefined) {
      trkpt.ele('ele').txt(coord.elevation.toFixed(1))
    }
  }

  // Also add a route (for devices that prefer routes over tracks)
  const rte = gpx.ele('rte')
  rte.ele('name').txt(name)
  rte.ele('type').txt('Cycling')

  for (const coord of coordinates) {
    const rtept = rte.ele('rtept', {
      lat: coord.lat.toFixed(6),
      lon: coord.lng.toFixed(6)
    })

    if (coord.elevation !== undefined) {
      rtept.ele('ele').txt(coord.elevation.toFixed(1))
    }
  }

  return gpx.end({ prettyPrint: true })
}
