package sql

import (
	"errors"
	"fmt"
	"github.com/SimplyMehmet/echelon/back-end/repository/sql/models"
	"github.com/SimplyMehmet/echelon/back-end/repository/startgg"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"time"
)

func (r *Repository) GetEvents() ([]models.Event, error) {
	var model []models.Event
	// do not forget should be paginated
	r.db.Model(&models.Event{}).Preload("Player").Preload("Season").Limit(1000).Find(&model)
	if r.db.Error != nil && !errors.Is(gorm.ErrRecordNotFound, r.db.Error) {
		return nil, r.db.Error
	}

	return model, nil
}

func (r *Repository) GetEventByID(id uuid.UUID) (models.Event, error) {
	model := models.Event{
		ID: id,
	}

	r.db.Model(&models.Event{}).Preload("Sets").Find(&model)
	if r.db.Error != nil && !errors.Is(gorm.ErrRecordNotFound, r.db.Error) {
		return model, r.db.Error
	}

	return model, nil
}

func (r *Repository) GetEventsOfToday() ([]models.Event, error) {
	completedStatus := "COMPLETED"
	now := time.Now()
	startOfDay := time.Date(
		now.Year(),
		now.Month(),
		now.Day(),
		0, 0, 0, 0,
		now.Location(),
	)

	endOfDay := startOfDay.Add(24 * time.Hour)

	var model []models.Event
	r.db.Model(&models.Event{}).Where(
		"starts_at >= ? AND starts_at < ? AND status != ?",
		startOfDay,
		endOfDay,
		completedStatus,
	).Preload("Season").Find(&model)

	if r.db.Error != nil && !errors.Is(gorm.ErrRecordNotFound, r.db.Error) {
		return nil, r.db.Error
	}

	return model, nil
}

func (r *Repository) UpsertStartGGEvent(event startgg.Event, seasonID uuid.UUID) (models.Event, error) {
	eventModel := models.Event{
		Name:            event.Name,
		SeasonID:        seasonID,
		StartsAt:        event.StartsAt,
		Location:        event.Location,
		StartGGID:       event.ID,
		PointMultiplier: event.PointMultiplier,
		Status:          event.State,
		PlayerCount:     event.Entrants,
	}

	r.db.Model(&models.Event{}).
		Where("start_gg_id = ?", eventModel.StartGGID).
		Assign(map[string]interface{}{
			"starts_at":        eventModel.StartsAt,
			"point_multiplier": eventModel.PointMultiplier,
			"player_count":     eventModel.PlayerCount,
			"season_id":        eventModel.SeasonID,
			"location":         eventModel.Location,
			"name":             eventModel.Name,
		}).FirstOrCreate(&eventModel)

	if r.db.Error != nil {
		return models.Event{}, r.db.Error
	}

	return eventModel, nil
}

// DeleteAllSetsAndPlayerSetsOfEvent should be transactional
func (r *Repository) DeleteAllSetsAndPlayerSetsOfEvent(eventID uuid.UUID) error {
	var model []models.Set
	r.db.Model(&models.Set{}).Where("event_id = ?", eventID).Find(&model)
	if r.db.Error != nil && !errors.Is(gorm.ErrRecordNotFound, r.db.Error) {
		return fmt.Errorf("could not get event related sets %v", r.db.Error)
	}

	if len(model) == 0 {
		return nil
	}

	var setIdCollection []uuid.UUID
	for _, set := range model {
		setIdCollection = append(setIdCollection, set.ID)
	}

	if err := r.db.Where("set_id in (?)", setIdCollection).Delete(&models.PlayerSet{}).Error; err != nil {
		return fmt.Errorf("could not delete sets %v", err)
	}

	if err := r.db.Where("id in (?)", setIdCollection).Delete(&models.Set{}).Error; err != nil {
		return fmt.Errorf("could not delete sets %v", err)
	}

	return nil
}
