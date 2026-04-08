export { LandmassPlanet } from './LandmassPlanet';
export { RiversPlanet } from './RiversPlanet';
export { GasPlanet } from './GasPlanet';
export { StarPlanet } from './StarPlanet';
export { GalaxyPlanet } from './GalaxyPlanet';
export { NoAtmospherePlanet } from './NoAtmospherePlanet';
export { AsteroidPlanet } from './AsteroidPlanet';
export { BlackHolePlanet } from './BlackHolePlanet';
export { IceWorldPlanet } from './IceWorldPlanet';
export { LavaWorldPlanet } from './LavaWorldPlanet';
export { DryTerranPlanet } from './DryTerranPlanet';
export { GasLayersPlanet } from './GasLayersPlanet';

import { PlanetRenderer } from '../core/PlanetRenderer';
import { LandmassPlanet } from './LandmassPlanet';
import { RiversPlanet } from './RiversPlanet';
import { GasPlanet } from './GasPlanet';
import { StarPlanet } from './StarPlanet';
import { GalaxyPlanet } from './GalaxyPlanet';
import { NoAtmospherePlanet } from './NoAtmospherePlanet';
import { AsteroidPlanet } from './AsteroidPlanet';
import { BlackHolePlanet } from './BlackHolePlanet';
import { IceWorldPlanet } from './IceWorldPlanet';
import { LavaWorldPlanet } from './LavaWorldPlanet';
import { DryTerranPlanet } from './DryTerranPlanet';
import { GasLayersPlanet } from './GasLayersPlanet';

export type PlanetType =
  | 'landmass'
  | 'rivers'
  | 'gas'
  | 'star'
  | 'galaxy'
  | 'noAtmosphere'
  | 'asteroid'
  | 'blackhole'
  | 'ice'
  | 'lava'
  | 'dry'
  | 'gasLayers';

export const PLANET_TYPES: { type: PlanetType; name: string }[] = [
  { type: 'rivers', name: 'Terran Wet' },
  { type: 'dry', name: 'Terran Dry' },
  { type: 'landmass', name: 'Islands' },
  { type: 'noAtmosphere', name: 'No Atmosphere' },
  { type: 'gas', name: 'Gas Giant 1' },
  { type: 'gasLayers', name: 'Gas Giant 2' },
  { type: 'ice', name: 'Ice World' },
  { type: 'lava', name: 'Lava World' },
  { type: 'asteroid', name: 'Asteroid' },
  { type: 'blackhole', name: 'Black Hole' },
  { type: 'galaxy', name: 'Galaxy' },
  { type: 'star', name: 'Star' },
];

export function createPlanet(type: PlanetType): PlanetRenderer {
  switch (type) {
    case 'landmass':
      return new LandmassPlanet();
    case 'rivers':
      return new RiversPlanet();
    case 'gas':
      return new GasPlanet();
    case 'star':
      return new StarPlanet();
    case 'galaxy':
      return new GalaxyPlanet();
    case 'noAtmosphere':
      return new NoAtmospherePlanet();
    case 'asteroid':
      return new AsteroidPlanet();
    case 'blackhole':
      return new BlackHolePlanet();
    case 'ice':
      return new IceWorldPlanet();
    case 'lava':
      return new LavaWorldPlanet();
    case 'dry':
      return new DryTerranPlanet();
    case 'gasLayers':
      return new GasLayersPlanet();
    default:
      return new LandmassPlanet();
  }
}

// Get planet info for layer controls
export function getPlanetInfo(type: PlanetType): { hasLayers: boolean; layerNames: string[]; supportsLight: boolean } {
  switch (type) {
    case 'landmass':
      return { hasLayers: true, layerNames: ['Water', 'Land', 'Cloud'], supportsLight: true };
    case 'rivers':
      return { hasLayers: true, layerNames: ['Land', 'Cloud'], supportsLight: true };
    case 'gas':
      return { hasLayers: true, layerNames: ['Cloud', 'Cloud2'], supportsLight: true };
    case 'gasLayers':
      return { hasLayers: true, layerNames: ['GasLayers', 'Ring'], supportsLight: true };
    case 'star':
      return { hasLayers: true, layerNames: ['Blobs', 'Star', 'StarFlares'], supportsLight: false };
    case 'galaxy':
      return { hasLayers: false, layerNames: [], supportsLight: false };
    case 'noAtmosphere':
      return { hasLayers: false, layerNames: [], supportsLight: true };
    case 'asteroid':
      return { hasLayers: false, layerNames: [], supportsLight: true };
    case 'blackhole':
      return { hasLayers: true, layerNames: ['BlackHole', 'Disk'], supportsLight: false };
    case 'ice':
      return { hasLayers: true, layerNames: ['Land', 'Lakes', 'Clouds'], supportsLight: true };
    case 'lava':
      return { hasLayers: false, layerNames: [], supportsLight: true };
    case 'dry':
      return { hasLayers: false, layerNames: [], supportsLight: true };
    default:
      return { hasLayers: false, layerNames: [], supportsLight: true };
  }
}
