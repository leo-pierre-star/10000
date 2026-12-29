/*
 * Chef d'orchestre des animations.
 *   enqueue(tâche)     joue les tâches l'une après l'autre (score, puis rétrogradation, puis palier…)
 *   track(animation)   transforme une animation GSAP en promesse, annulable
 *   cancelAll()        coupe tout : animations en cours, tâches en attente et sons
 * Une promesse annulée est rejetée avec CANCELLED, ce qui interrompt aussi la suite de la tâche.
 */
(() => {
  const { stopAllSounds } = App.synth;

  const CANCELLED = Symbol('animation annulée');

  const running = new Set(); // { animation, reject }
  const cancelListeners = [];
  let queue = Promise.resolve();
  let generation = 0; // augmente à chaque cancelAll() : les tâches des générations passées sont ignorées

  function track(animation) {
    const promise = new Promise((resolve, reject) => {
      const entry = { animation, reject };
      running.add(entry);
      const onComplete = animation.eventCallback('onComplete');
      animation.eventCallback('onComplete', () => {
        running.delete(entry);
        onComplete?.();
        resolve();
      });
    });
    promise.catch(() => {}); // une annulation que personne n'attend n'est pas une erreur
    return promise;
  }

  function wait(seconds) {
    return track(gsap.delayedCall(seconds, () => {}));
  }

  /* Exécute `action` dans `seconds` secondes, sauf annulation entre-temps. */
  function later(seconds, action) {
    track(gsap.delayedCall(seconds, action));
  }

  /* Attrape les annulations, laisse passer les vraies erreurs. */
  function ignoreCancellation(error) {
    if (error !== CANCELLED) throw error;
  }

  function enqueue(task) {
    const taskGeneration = generation;
    queue = queue
      .then(() => (taskGeneration === generation ? task() : null))
      .catch(ignoreCancellation)
      .catch((error) => console.error(error));
  }

  /* `listener` est appelé à chaque cancelAll(), pour nettoyer ce qui reste à l'écran. */
  function onCancel(listener) {
    cancelListeners.push(listener);
  }

  function cancelAll() {
    generation += 1;
    const cancelled = [...running];
    running.clear();
    cancelled.forEach(({ animation, reject }) => {
      animation.kill();
      reject(CANCELLED);
    });
    stopAllSounds();
    cancelListeners.forEach((listener) => listener());
  }

  App.scheduler = { CANCELLED, track, wait, later, ignoreCancellation, enqueue, onCancel, cancelAll };
})();
