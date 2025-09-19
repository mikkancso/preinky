import { vec3 } from 'gl-matrix';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface SphericalRectangle {
  north: number;
  south: number;
  east: number;
  west: number;
}

export class SphericalMath {
  private static readonly EARTH_RADIUS = 1.0; // Normalized radius for our globe
  private static readonly LATITUDE_THRESHOLD = 15.0; // degrees
  private static readonly LONGITUDE_THRESHOLD = 15.0; // degrees

  /**
   * Convert latitude/longitude to 3D coordinates on a unit sphere
   */
  public latLngTo3D(lat: number, lng: number): vec3 {
    const latRad = (lat * Math.PI) / 180;
    const lngRad = (lng * Math.PI) / 180;

    const x = Math.cos(latRad) * Math.cos(lngRad);
    const y = Math.sin(latRad);
    const z = Math.cos(latRad) * Math.sin(lngRad);

    return vec3.fromValues(x, y, z);
  }

  /**
   * Convert 3D coordinates back to latitude/longitude
   */
  public vec3ToLatLng(position: vec3): LatLng {
    const lat = (Math.asin(position[1]) * 180) / Math.PI;
    const lng = (Math.atan2(position[2], position[0]) * 180) / Math.PI;

    return { lat, lng };
  }

  /**
   * Calculate great circle distance between two points on a sphere
   */
  public greatCircleDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number {
    const lat1Rad = (lat1 * Math.PI) / 180;
    const lng1Rad = (lng1 * Math.PI) / 180;
    const lat2Rad = (lat2 * Math.PI) / 180;
    const lng2Rad = (lng2 * Math.PI) / 180;

    const dLat = lat2Rad - lat1Rad;
    const dLng = lng2Rad - lng1Rad;

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1Rad) *
        Math.cos(lat2Rad) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return SphericalMath.EARTH_RADIUS * c;
  }

  /**
   * Calculate bearing from point A to point B
   */
  public bearing(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number {
    const lat1Rad = (lat1 * Math.PI) / 180;
    const lng1Rad = (lng1 * Math.PI) / 180;
    const lat2Rad = (lat2 * Math.PI) / 180;
    const lng2Rad = (lng2 * Math.PI) / 180;

    const dLng = lng2Rad - lng1Rad;

    const y = Math.sin(dLng) * Math.cos(lat2Rad);
    const x =
      Math.cos(lat1Rad) * Math.sin(lat2Rad) -
      Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLng);

    let bearing = (Math.atan2(y, x) * 180) / Math.PI;
    return (bearing + 360) % 360;
  }

  /**
   * Check if a point is within a spherical rectangle
   */
  public isPointInSphericalRectangle(
    lat: number,
    lng: number,
    rect: SphericalRectangle
  ): boolean {
    // Handle longitude wrapping around the date line
    let lngNormalized = lng;
    if (rect.west > rect.east) {
      // Rectangle crosses the date line
      if (lng < 0) lngNormalized += 360;
    }

    return (
      lat >= rect.south &&
      lat <= rect.north &&
      lngNormalized >= rect.west &&
      lngNormalized <= rect.east
    );
  }

  /**
   * Generate a random spherical rectangle
   */
  public generateRandomSphericalRectangle(): SphericalRectangle {
    const latRange = 20 + Math.random() * 30; // 20-50 degrees
    const lngRange = 20 + Math.random() * 40; // 20-60 degrees

    const centerLat = (Math.random() - 0.5) * 120; // -60 to 60 degrees
    const centerLng = (Math.random() - 0.5) * 360; // -180 to 180 degrees

    return {
      north: centerLat + latRange / 2,
      south: centerLat - latRange / 2,
      east: centerLng + lngRange / 2,
      west: centerLng - lngRange / 2,
    };
  }

  /**
   * Find cities that form a near-rectangular pattern
   */
  public findRectangularCities(
    cities: Array<{ name: string; lat: number; lng: number }>
  ): Array<{ name: string; lat: number; lng: number }> | null {
    if (cities.length < 4) return null;

    // Randomize the order of cities
    const shuffledCities = [...cities].sort(() => Math.random() - 0.5);

    // Try each city as candidate A
    for (let i = 0; i < shuffledCities.length; i++) {
      const cityA = shuffledCities[i];

      // Find cities with similar latitude to city A
      const citiesWithSimilarLat = shuffledCities.filter(
        city =>
          city !== cityA &&
          Math.abs(city.lat - cityA.lat) <= SphericalMath.LATITUDE_THRESHOLD
      );

      if (citiesWithSimilarLat.length === 0) continue;

      // Try each city with similar latitude as city B
      for (const cityB of citiesWithSimilarLat) {
        // Find cities with similar longitude to city A
        const citiesWithSimilarLng = shuffledCities.filter(
          city =>
            city !== cityA &&
            city !== cityB &&
            Math.abs(city.lng - cityA.lng) <= SphericalMath.LONGITUDE_THRESHOLD
        );

        if (citiesWithSimilarLng.length === 0) continue;

        // Try each city with similar longitude as city C
        for (const cityC of citiesWithSimilarLng) {
          // Find city D: similar latitude to city C and similar longitude to city B
          const cityD = shuffledCities.find(
            city =>
              city !== cityA &&
              city !== cityB &&
              city !== cityC &&
              Math.abs(city.lat - cityC.lat) <=
                SphericalMath.LATITUDE_THRESHOLD &&
              Math.abs(city.lng - cityB.lng) <=
                SphericalMath.LONGITUDE_THRESHOLD
          );

          if (cityD) {
            // Found our rectangle! Return the four cities
            return [cityA, cityB, cityC, cityD];
          }
        }
      }
    }

    return null;
  }
}
