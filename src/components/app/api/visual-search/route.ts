export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('Datos recibidos de la búsqueda:', body);

    return Response.json(
      {
        message: 'Búsqueda visual procesada con éxito',
        detectedObject: body.detectedObject || null,
        matches: [],
      },
      { status: 200 },
    );
  } catch (err) {
    console.error('Error procesando la solicitud:', err);
    return Response.json(
      { error: 'Error interno del servidor' },
      { status: 500 },
    );
  }
}