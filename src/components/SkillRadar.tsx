import type { SkillRadarModel } from '../lib/skills';

type Props = {
  model: SkillRadarModel;
};

export default function SkillRadar({ model }: Props) {
  const { issues, totalSkills } = model;

  return (
    <section className="card home-section attention">
      <div className="home-section-head">
        <div className="home-section-copy">
          <h2>Skill radar</h2>
          <div className="small">Skills that are disabled or missing requirements.</div>
        </div>
        <div className="home-section-count mono">{issues.length}</div>
      </div>

      {totalSkills === 0 ? (
        <div className="home-empty small">No skills found. Run <code>./refresh.sh</code>.</div>
      ) : issues.length === 0 ? (
        <div className="home-empty small">All {totalSkills} skills operational.</div>
      ) : (
        <div className="home-list">
          {issues.map((item) => (
            <article key={item.key} className="home-item">
              <div className="home-item-top">
                <div className="home-item-copy">
                  <div className="home-item-title">
                    <b>{item.name}</b>
                  </div>
                  <div className="home-item-reason">{item.reason}</div>
                </div>

                <div className="home-item-badges">
                  {item.disabled ? <span className="badge err">disabled</span> : null}
                  {item.missing.length > 0 ? <span className="badge idle">missing deps</span> : null}
                </div>
              </div>

              {item.description ? (
                <div className="home-item-meta small mono">{item.description}</div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
