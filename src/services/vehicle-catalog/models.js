// «model» classes: Vehicle (IVehicle) has 3..* Photo (IPhoto)
class Photo {
  constructor(url, order) { this.url = url; this.order = order; }
  getUrl() { return this.url; }
  getOrder() { return this.order; }
}
class Vehicle {
  constructor({ id = null, name, model = '', year = null, mileage = null, damageType = '', running = false, photos = [], description = '', published = false }) {
    Object.assign(this, { id, name, model, year: year === null || year === '' ? null : Number(year), mileage: mileage === null || mileage === '' ? null : Number(mileage),
      damageType, running: Boolean(running), description, published: Boolean(published) });
    this.photos = (photos || []).filter(Boolean).map((u, i) => new Photo(String(u).trim(), i));
  }
  getId() { return this.id; }
  getName() { return this.name; }
  getModel() { return this.model; }
  getYear() { return this.year; }
  getMileage() { return this.mileage; }
  getDamageType() { return this.damageType; }
  isRunning() { return this.running; }
  getPhotos() { return this.photos; }
  isPublished() { return this.published; }
  toJSON() {
    return { id: this.id, name: this.name, model: this.model, year: this.year, mileage: this.mileage, damageType: this.damageType,
      running: this.running, description: this.description, published: this.published, photos: this.photos.map((p) => p.getUrl()) };
  }
}
module.exports = { Vehicle, Photo };
