export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Aquí procesas los datos de la búsqueda (image64, catálogo, etc.)
    console.log('Datos recibidos:', body);

    // Retorna la respuesta correspondiente
    return Response.json({
      message: 'Búsqueda visual procesada con éxito',
      detectedObject: body.detectedObject || null,
      matches: []
    }, { status: 200 });

  } catch (error) {
    console.error('Error procesando búsqueda:', error);
    return Response.json({
      error: 'Error interno del servidor'
    }, { status: 500 });
  }
}