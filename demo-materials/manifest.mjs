export const demoMaterials=[{"kind": "file", "name": "Календарь.png", "size": 19813, "url": "./demo-materials/calendar.png", "mime": "image/png"}, {"kind": "file", "name": "Календарь.pdf", "size": 24666, "url": "./demo-materials/calendar.pdf", "mime": "application/pdf"}, {"kind": "file", "name": "Справка.docx", "size": 936, "url": "./demo-materials/public-guide.docx", "mime": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"}, {"kind": "file", "name": "Дни по месяцам.xlsx", "size": 5158, "url": "./demo-materials/calendar.xlsx", "mime": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}, {"kind": "file", "name": "Материалы.zip", "size": 1142, "url": "./demo-materials/public-materials.zip", "mime": "application/zip"}];

// Each demo scenario gets an independent material list. The typical sample has exactly one calendar.
export function scenarioMaterials(scenario,type){
 const source=scenario==='maximum'?demoMaterials:scenario==='typical'&&type==='number'?demoMaterials.slice(0,1):[];
 return source.map(material=>({...material}));
}
