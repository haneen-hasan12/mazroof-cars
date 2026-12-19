// Adapter for the Vehicle DB (IVehicleDB)
const { implement } = require('../../core/interface');
const { IVehicleDB } = require('./interfaces');
const { Vehicle } = require('./models');

const toVehicle = (r) => r && new Vehicle({ id: r.id, name: r.name, model: r.model, year: r.year, mileage: r.mileage, damageType: r.damage_type,
  running: r.running, photos: r.photos, description: r.description, published: r.published });
const params = (v) => [v.getName(), v.getModel(), v.getYear(), v.getMileage(), v.getDamageType(), v.isRunning(),
  JSON.stringify(v.getPhotos().map((p) => p.getUrl())), v.description, v.isPublished()];

class VehicleDB {
  constructor(pool) { this.pool = pool; implement(this, IVehicleDB); }
  async findAll() { const { rows } = await this.pool.query('SELECT * FROM vehicles ORDER BY id'); return rows.map(toVehicle); }
  async findById(id) { const { rows } = await this.pool.query('SELECT * FROM vehicles WHERE id=$1', [id]); return toVehicle(rows[0]); }
  async save(v) {
    const { rows } = await this.pool.query(`INSERT INTO vehicles (name, model, year, mileage, damage_type, running, photos, description, published)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, params(v));
    return toVehicle(rows[0]);
  }
  async update(v) {
    const { rows } = await this.pool.query(`UPDATE vehicles SET name=$2, model=$3, year=$4, mileage=$5, damage_type=$6, running=$7, photos=$8,
      description=$9, published=$10 WHERE id=$1 RETURNING *`, [v.getId(), ...params(v)]);
    return toVehicle(rows[0]);
  }
  async delete(id) { await this.pool.query('DELETE FROM vehicles WHERE id=$1', [id]); }
}
module.exports = VehicleDB;
