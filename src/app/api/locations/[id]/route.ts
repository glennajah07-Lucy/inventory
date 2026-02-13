import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await req.json();
        const { name, address, type, phone } = body;
        await pool.query('UPDATE locations SET name=?, address=?, type=?, phone=? WHERE id=?', [name, address || null, type || 'kantor_cabang', phone || null, id]);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('PUT /api/locations/[id] error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        await pool.query('DELETE FROM locations WHERE id = ?', [id]);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('DELETE /api/locations/[id] error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
