// Genera archivos .xlsx en memoria (sin escribir a disco) para que las
// rutas de exportación los manden directo como descarga.
const ExcelJS = require('exceljs');

// columnas: [{ header, key, width }], filas: [{...}]
async function generarWorkbook(hojas) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Ben Carrillo — panel admin';
  wb.created = new Date();

  hojas.forEach(({ nombre, columnas, filas }) => {
    const sheet = wb.addWorksheet(nombre);
    sheet.columns = columnas;
    sheet.getRow(1).font = { bold: true };
    filas.forEach((fila) => sheet.addRow(fila));
  });

  return wb.xlsx.writeBuffer();
}

module.exports = { generarWorkbook };
