// Break Thy Rule Garment Lab: the parts of Form Studio's Fabric Studio the lab uses.
export { createGarmentTemplate, emptyGarmentProject, bodyMeasurementsForProfile, DEFAULT_AVATAR_PROFILE, AVATAR_PRESETS, FABRIC_PRESETS,
 avatarForSize, gradeGarment, addPatternDetail, analyzeGarmentFit, bindPatternEdges, autoBindPatternEdges, autoMatchSeamsByProximity,
 auditGarment, tracePatternImage, markerEfficiency, serializeGarment, parseGarment, recalculateSeamEase, polygonArea, piecePerimeter, edgeLength } from "FORM_APP/fabric-engine.ts";
export { updatePatternPiece, mirrorPatternPiece, applyPointGrade, walkGarmentSeams } from "FORM_APP/fabric-pattern-tools.ts";
export { patternOutline, patternEdgeLength, movePatternPoint, pointAlongPatternEdge, samplePatternEdge } from "FORM_APP/fabric-pattern-geometry.ts";
export { patternGraphicBounds, validateGarmentGraphics, loadGraphicImage, garmentUV, garmentPieceTexture } from "FORM_APP/fabric-graphics.ts";
export { prepareGarmentPreviewMeshes, garmentSolverProfile } from "FORM_APP/fabric-topology.ts";
export { buildGarmentClothTopology, placementPlan } from "BTR_DIR/btr-topology.ts";
export { measuredStockPieces } from "FORM_APP/fabric-stock.ts";
export { builtInAvatarCollider, createBuiltInAvatar, buildAvatarMeshSdf, inferAvatarMeasurements } from "FORM_APP/avatar-model.ts";
export { createFittingBody } from "FORM_APP/fitting-body.ts";
export { STOCK_GARMENTS } from "FORM_APP/fabric-stock.ts";
export { buildBodySdf } from "BTR_DIR/btr-sdf.ts";
