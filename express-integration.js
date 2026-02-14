/**
 * Integración del Sistema de Colas para Express
 * Archivo de integración para usar el sistema de colas con Express
 */

const QueueSystem = require('./QueueSystem');
const HookSystem = require('../hooked/hooks'); // Usar el sistema de hooks de @expressed/hooked/

class ExpressQueueIntegration {
  /**
   * Constructor de la integración
   * @param {Object} options - Opciones de configuración
   */
  constructor(options = {}) {
    // Crear instancia del sistema de hooks
    this.hooks = new HookSystem();
    
    // Crear instancia del sistema de colas con los hooks
    this.queueSystem = new QueueSystem({...options, hooks: this.hooks});
  }

  /**
   * Obtiene el sistema de colas
   * @returns {QueueSystem} - Instancia del sistema de colas
   */
  getQueueSystem() {
    return this.queueSystem;
  }

  /**
   * Obtiene el sistema de hooks
   * @returns {HookSystem} - Instancia del sistema de hooks
   */
  getHooks() {
    return this.hooks;
  }

  /**
   * Crea una cola específica con hooks personalizados
   * @param {string} queueName - Nombre de la cola
   * @param {Object} options - Opciones específicas para la cola
   * @param {Object} hooks - Sistema de hooks específico para esta cola (opcional)
   * @returns {Object} - Cola creada
   */
  createQueue(queueName, options = {}, hooks = null) {
    // Si se proporcionan hooks específicos para esta cola, usarlos
    if (hooks) {
      options.hooks = hooks;
    }

    // Crear la cola con las opciones
    return this.queueSystem.getOrCreateQueue(queueName, options);
  }

  /**
   * Agrega una tarea a una cola
   * @param {string} queueName - Nombre de la cola
   * @param {Function} task - Función que representa la tarea
   * @param {Object} data - Datos para la tarea
   * @param {number} priority - Prioridad de la tarea
   * @returns {string} - ID único de la tarea
   */
  addTask(queueName, task, data = {}, priority = 0) {
    return this.queueSystem.addTask(queueName, task, data, priority);
  }

  /**
   * Inicia la ejecución de tareas en todas las colas
   */
  start() {
    this.queueSystem.start();
  }

  /**
   * Detiene la ejecución de tareas en todas las colas
   */
  stop() {
    this.queueSystem.stop();
  }

  /**
   * Obtiene el estado actual del sistema de colas
   * @returns {Object} - Estado del sistema de colas
   */
  getStatus() {
    return this.queueSystem.getStatus();
  }

  /**
   * Reintenta todas las tareas fallidas en una cola específica
   * @param {string} queueName - Nombre de la cola
   */
  retryFailedTasks(queueName) {
    this.queueSystem.retryFailedTasks(queueName);
  }

  /**
   * Middleware para inyectar el sistema de colas en las solicitudes de Express
   * @returns {Function} - Middleware de Express
   */
  queueMiddleware() {
    return (req, res, next) => {
      // Inyectar el sistema de colas y hooks en el objeto de solicitud
      req.queueSystem = this.queueSystem;
      req.queueHooks = this.hooks;
      req.createQueue = this.createQueue.bind(this);
      req.addTask = this.addTask.bind(this);
      req.getQueueStatus = this.getStatus.bind(this);
      
      next();
    };
  }
}

module.exports = ExpressQueueIntegration;