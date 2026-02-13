import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { RowDataPacket } from 'mysql2';

export async function GET() {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            'SELECT `key`, `value`, `label`, `group` FROM settings ORDER BY `group`, `key`'
        );

        // Group settings by group
        const grouped: Record<string, Record<string, { value: string; label: string }>> = {};
        for (const row of rows as RowDataPacket[]) {
            if (!grouped[row.group]) grouped[row.group] = {};
            grouped[row.group][row.key] = { value: row.value, label: row.label };
        }

        // Also return flat key-value map for easy access
        const flat: Record<string, string> = {};
        for (const row of rows as RowDataPacket[]) {
            flat[row.key] = row.value;
        }

        return NextResponse.json({ grouped, flat, raw: rows });
    } catch (error) {
        console.error('GET /api/settings error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PUT(req: NextRequest) {
    try {
        const body = await req.json();
        const { settings } = body as { settings: Record<string, string> };

        if (!settings || typeof settings !== 'object') {
            return NextResponse.json({ error: 'settings object required' }, { status: 400 });
        }

        // Update each setting
        for (const [key, value] of Object.entries(settings)) {
            await pool.query(
                'UPDATE settings SET `value` = ? WHERE `key` = ?',
                [value, key]
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('PUT /api/settings error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
