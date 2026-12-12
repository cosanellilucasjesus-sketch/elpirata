export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.image64) {
      return Response.json(
        {
          ok: false,
          error:
            'Envía una imagen válida codificada en base64 para analizar',
        },
        { status: 400 }
      );
    }

    console.log('Datos recibidos de la búsqueda:', body.image64.length);

    return Response.json(
      {
        message: 'Búsqueda visual procesada con éxito',
        detectedObject: body.detectedObject || null,
        matches: [],
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('Error procesando la solicitud:', err);
    return Response.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}