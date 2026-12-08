export interface EmbeddedCommandPlacement {
  target: string;
  flatIndex: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  chunkX: number;
  chunkZ: number;
  command: string;
  confidence: "inferred-transform";
}

export interface NativeChunkSignalInput {
  chunkX: number;
  chunkZ: number;
  dimensionId: number;
  kinds: string[];
}

interface NativeLoadDestination {
  readonly target: string;
  readonly chunkX: number;
  readonly chunkZ: number;
}

/** Both existing projections share one current-inspection coordinate lookup.
 * Keep every matching dimension/record in input order; this is source
 * correlation, not dimension inference or a new native proof.
 */
export function correlateStructureRuntimeWithNativeChunks(
  placements: readonly EmbeddedCommandPlacement[],
  destinations: readonly NativeLoadDestination[],
  chunks: readonly NativeChunkSignalInput[],
) {
  const matchesByCoordinate = new Map<string, NativeChunkSignalInput[]>();
  const key = (chunkX: number, chunkZ: number): string | undefined =>
    Number.isNaN(chunkX) || Number.isNaN(chunkZ)
      ? undefined : chunkX + ":" + chunkZ;
  const register = (position: { chunkX: number; chunkZ: number }): void => {
    const coordinate = key(position.chunkX, position.chunkZ);
    if (coordinate !== undefined && !matchesByCoordinate.has(coordinate)) {
      matchesByCoordinate.set(coordinate, []);
    }
  };
  for (const placement of placements) register(placement);
  for (const destination of destinations) register(destination);
  // Index only requested coordinates, and never scan if nothing needs correlation.
  if (matchesByCoordinate.size > 0) {
    for (const chunk of chunks) {
      const coordinate = key(chunk.chunkX, chunk.chunkZ);
      if (coordinate !== undefined) matchesByCoordinate.get(coordinate)?.push(chunk);
    }
  }
  const matches = (position: { chunkX: number; chunkZ: number }): readonly NativeChunkSignalInput[] => {
    const coordinate = key(position.chunkX, position.chunkZ);
    return coordinate === undefined ? [] : matchesByCoordinate.get(coordinate) ?? [];
  };
  return {
    embeddedCommandNativeCorrelations: placements.map((placement) => ({
      ...placement,
      matches: matches(placement)
        .map((chunk) => ({
          dimensionId: chunk.dimensionId,
          kinds: [...chunk.kinds].sort(),
          hasBlockEntityEvidence: chunk.kinds.includes("BlockEntity"),
          hasPendingTickEvidence: chunk.kinds.includes("PendingTicks"),
          hasRandomTickEvidence: chunk.kinds.includes("RandomTicks"),
        }))
        .sort((a, b) => a.dimensionId - b.dimensionId),
    })),
    nativeChunkCorrelations: destinations.map((destination) => ({
      target: destination.target,
      chunkX: destination.chunkX,
      chunkZ: destination.chunkZ,
      matches: matches(destination).map((chunk) => ({
        dimensionId: chunk.dimensionId,
        kinds: chunk.kinds,
      })),
    })),
  };
}

/** Preserve the existing standalone projection API. */
export function correlateEmbeddedCommandsWithNativeChunks(
  placements: readonly EmbeddedCommandPlacement[],
  chunks: readonly NativeChunkSignalInput[],
) {
  return correlateStructureRuntimeWithNativeChunks(placements, [], chunks)
    .embeddedCommandNativeCorrelations;
}
