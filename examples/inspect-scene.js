// Satoshi Live run_action: тело AsyncFunction, UTF-8 без BOM.
// Пример только читает данные. Подтверждение GM всё равно обязательно.
// Возвращается просматриваемая сцена после готовности canvas, не activeScene мира.
const scene = canvas?.ready === true ? canvas.scene : null;

if (!scene) {
  log("Просматриваемая сцена ещё не готова.");
  return { scene: null, counts: null };
}

const counts = {};
for (const key of ["tokens", "tiles", "walls", "lights", "sounds", "drawings", "notes", "templates", "regions"]) {
  const collection = scene[key];
  const size = collection?.size ?? collection?.length;
  counts[key] = Number.isInteger(size) && size >= 0 ? size : null;
}

const result = {
  scene: { id: scene.id, uuid: scene.uuid, name: scene.name },
  counts
};

log("Просматриваемая сцена:", result.scene);
log("Количество объектов:", counts);
return result;
