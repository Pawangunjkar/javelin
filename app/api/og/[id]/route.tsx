import { ImageResponse } from 'next/og';
import { getQuestionDetail } from '@/lib/db/queries';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const detail = await getQuestionDetail(id);

  const title = detail?.question.question ?? 'Javelin — Visual Java Interview Atlas';
  const topic = detail?.topic.name ?? 'Java Backend';
  const badge = detail?.question.id ?? id;

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#080c14',
          color: '#f1f5f9',
          padding: '60px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              backgroundColor: '#f59e0b',
              color: '#080c14',
              padding: '8px 18px',
              borderRadius: '10px',
              fontSize: '24px',
              fontWeight: 700,
            }}
          >
            {badge}
          </div>
          <div style={{ fontSize: '24px', color: '#38bdf8', fontWeight: 600 }}>
            {topic}
          </div>
        </div>

        <div
          style={{
            fontSize: '46px',
            fontWeight: 700,
            lineHeight: 1.2,
            maxWidth: '1040px',
          }}
        >
          {title}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '2px solid #1e293b',
            paddingTop: '24px',
            fontSize: '22px',
            color: '#94a3b8',
          }}
        >
          <span>Javelin · Visual Java Interview Atlas</span>
          <span style={{ color: '#f59e0b' }}>
            See how Java works. Then say it in 60s.
          </span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
